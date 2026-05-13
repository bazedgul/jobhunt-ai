import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { openCheckout, PLANS } from '../lib/payments'

// Icons
const Icons = {
  check: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>,
  star: <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
  arrow: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>,
  play: <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>,
  linkedin: <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>,
  indeed: <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M11.5 1C5.1 1 0 6.1 0 12.5S5.1 24 11.5 24 23 18.9 23 12.5 17.9 1 11.5 1zm3.7 14.1c0 .6-.5 1.1-1.1 1.1s-1.1-.5-1.1-1.1V9.9c0-.6.5-1.1 1.1-1.1s1.1.5 1.1 1.1v5.2z"/></svg>,
  glassdoor: <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.6 0 12 0zm5 17H7v-2h10v2zm0-4H7v-2h10v2zm0-4H7V7h10v2z"/></svg>,
  chrome: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><line x1="21.17" y1="8" x2="12" y2="8"/><line x1="3.95" y1="6.06" x2="8.54" y2="14"/><line x1="10.88" y1="21.94" x2="15.46" y2="14"/></svg>,
  calendar: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  brain: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/><circle cx="7.5" cy="14.5" r="1.5"/><circle cx="16.5" cy="14.5" r="1.5"/></svg>,
  shield: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
  zap: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>,
  users: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  target: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>,
  bell: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>,
  file: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>,
  menu: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>,
  x: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
}

// Animated Counter
const Counter = ({ end, duration = 2, suffix = '' }) => {
  const [count, setCount] = useState(0)

  useEffect(() => {
    let startTime
    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp
      const progress = Math.min((timestamp - startTime) / (duration * 1000), 1)
      setCount(Math.floor(progress * end))
      if (progress < 1) requestAnimationFrame(animate)
    }
    requestAnimationFrame(animate)
  }, [end, duration])

  return <span>{count.toLocaleString()}{suffix}</span>
}

// Pricing Card
const PricingCard = ({ plan, price, period, features, popular, cta, onSelect }) => (
  <motion.div
    whileHover={{ y: -8, scale: 1.02 }}
    className={`relative rounded-2xl p-6 lg:p-8 border transition-all ${
      popular
        ? 'bg-gradient-to-br from-neon-cyan/10 via-neon-purple/10 to-neon-orange/10 border-neon-cyan/30 shadow-xl shadow-neon-cyan/10'
        : 'bg-white/[0.02] border-white/10 hover:border-white/20'
    }`}
  >
    {popular && (
      <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 bg-gradient-to-r from-neon-cyan to-neon-purple rounded-full text-xs font-semibold text-black">
        MOST POPULAR
      </div>
    )}
    <div className="text-center mb-6">
      <h3 className="text-lg font-semibold text-white mb-2">{plan}</h3>
      <div className="flex items-baseline justify-center gap-1">
        <span className="text-4xl lg:text-5xl font-bold text-white">${price}</span>
        {period && <span className="text-gray-400">/{period}</span>}
      </div>
    </div>
    <ul className="space-y-3 mb-8">
      {features.map((feature, i) => (
        <li key={i} className="flex items-start gap-3 text-sm text-gray-300">
          <span className="text-neon-green mt-0.5 flex-shrink-0">{Icons.check}</span>
          {feature}
        </li>
      ))}
    </ul>
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={() => onSelect(plan)}
      className={`w-full py-3 rounded-xl font-semibold transition-all ${
        popular
          ? 'bg-gradient-to-r from-neon-cyan to-neon-purple text-black hover:opacity-90'
          : 'bg-white/10 text-white hover:bg-white/20'
      }`}
    >
      {cta}
    </motion.button>
  </motion.div>
)

// Feature Card
const FeatureCard = ({ icon, title, description, delay }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ delay, duration: 0.5 }}
    whileHover={{ y: -4 }}
    className="p-6 rounded-2xl bg-white/[0.02] border border-white/5 hover:border-white/10 transition-all group"
  >
    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-neon-cyan/20 to-neon-purple/20 flex items-center justify-center text-neon-cyan mb-4 group-hover:scale-110 transition-transform">
      {icon}
    </div>
    <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
    <p className="text-sm text-gray-400 leading-relaxed">{description}</p>
  </motion.div>
)

// Testimonial Card
const TestimonialCard = ({ name, role, image, text, rating }) => (
  <motion.div
    whileHover={{ y: -4 }}
    className="p-6 rounded-2xl bg-white/[0.02] border border-white/5"
  >
    <div className="flex gap-1 mb-4">
      {[...Array(rating)].map((_, i) => (
        <span key={i} className="text-yellow-400">{Icons.star}</span>
      ))}
    </div>
    <p className="text-gray-300 text-sm leading-relaxed mb-4">"{text}"</p>
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-neon-cyan to-neon-purple flex items-center justify-center text-white font-semibold">
        {name[0]}
      </div>
      <div>
        <p className="text-white font-medium text-sm">{name}</p>
        <p className="text-gray-500 text-xs">{role}</p>
      </div>
    </div>
  </motion.div>
)

// FAQ Item
const FAQItem = ({ question, answer, isOpen, onClick }) => (
  <motion.div
    className="border-b border-white/5"
    initial={false}
  >
    <button
      onClick={onClick}
      className="w-full py-5 flex items-center justify-between text-left"
    >
      <span className="text-white font-medium pr-8">{question}</span>
      <motion.span
        animate={{ rotate: isOpen ? 45 : 0 }}
        className="text-neon-cyan flex-shrink-0"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
      </motion.span>
    </button>
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="overflow-hidden"
        >
          <p className="pb-5 text-gray-400 text-sm leading-relaxed">{answer}</p>
        </motion.div>
      )}
    </AnimatePresence>
  </motion.div>
)

// Main Landing Page
function LandingPage({ onGetStarted }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [openFAQ, setOpenFAQ] = useState(0)
  const [billingPeriod, setBillingPeriod] = useState('monthly')

  const features = [
    {
      icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="M11 8a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/></svg>,
      title: 'AI Job Finder',
      description: 'Search jobs from RemoteOK, Remotive & Jobicy with AI-powered matching and recommendations.'
    },
    {
      icon: Icons.chrome,
      title: 'Browser Extension',
      description: 'Save jobs from LinkedIn, Indeed & Glassdoor with one click. Auto-detect job details instantly.'
    },
    {
      icon: Icons.brain,
      title: 'AI-Powered Analysis',
      description: 'Get instant job match scores, skill gap analysis, and personalized recommendations.'
    },
    {
      icon: Icons.file,
      title: 'Cover Letter Generator',
      description: 'Generate tailored cover letters in seconds using AI. Customize and export as PDF.'
    },
    {
      icon: Icons.calendar,
      title: 'Unified Calendar',
      description: 'Track interviews, deadlines & follow-ups in one place. Sync with Google Calendar.'
    },
    {
      icon: Icons.users,
      title: 'Referral Network',
      description: 'Manage contacts, track referrals, and leverage your network for job opportunities.'
    },
    {
      icon: Icons.bell,
      title: 'Smart Reminders',
      description: 'Never miss a deadline. Get notifications for upcoming interviews and follow-ups.'
    },
    {
      icon: Icons.zap,
      title: 'Multiple AI Providers',
      description: 'Choose from OpenRouter (Free), Gemini (Pro), or Groq (Master) for AI features.'
    },
  ]

  const pricingPlans = [
    {
      plan: 'Free',
      price: 0,
      period: null,
      features: [
        '10 jobs via extension',
        'AI Job Finder (3 sources)',
        'Basic job tracking',
        'Application pipeline',
        'OpenRouter AI (Free)',
      ],
      popular: false,
      cta: 'Get Started Free'
    },
    {
      plan: 'Pro',
      price: billingPeriod === 'monthly' ? 9 : 7,
      period: 'mo',
      features: [
        '50 jobs tracking',
        'AI Job Finder + Gemini AI',
        'AI Job Analysis',
        'Cover Letter Generator',
        'Resume Matcher',
        'Google Calendar Sync',
        '7-day free trial',
      ],
      popular: true,
      cta: 'Start Free Trial'
    },
    {
      plan: 'Master',
      price: billingPeriod === 'monthly' ? 19 : 15,
      period: 'mo',
      features: [
        'Unlimited jobs',
        'Premium AI (Groq/Claude)',
        'All Pro features',
        'Priority support',
        'Early access features',
        'Interview Prep + Learning Hub',
      ],
      popular: false,
      cta: 'Upgrade to Master'
    },
  ]

  const testimonials = [
    {
      name: 'Sarah Chen',
      role: 'Software Engineer at Google',
      text: 'JobHunt AI helped me organize my job search and land my dream role. The AI cover letter generator saved me hours!',
      rating: 5
    },
    {
      name: 'Michael Park',
      role: 'Product Manager at Meta',
      text: 'The Chrome extension is a game changer. I save jobs from LinkedIn with one click and everything syncs automatically.',
      rating: 5
    },
    {
      name: 'Emily Johnson',
      role: 'UX Designer at Airbnb',
      text: 'Finally, a job tracker that actually works! The calendar integration and deadline reminders are incredibly helpful.',
      rating: 5
    },
  ]

  const faqs = [
    {
      question: 'How does the 7-day free trial work?',
      answer: 'Start your Pro trial instantly with no credit card required. You get full access to all Pro features for 7 days. After the trial, choose to subscribe or continue with the free plan.'
    },
    {
      question: 'Can I cancel my subscription anytime?',
      answer: 'Yes! You can cancel your subscription at any time with no questions asked. Your access continues until the end of your billing period.'
    },
    {
      question: 'Is my data secure?',
      answer: 'Absolutely. We use bank-level encryption and never share your data with third parties. Your job search information stays private and secure.'
    },
    {
      question: 'Which job sites are supported?',
      answer: 'Our Chrome extension works with LinkedIn, Indeed, and Glassdoor. Plus, our AI Job Finder searches RemoteOK, Remotive, and Jobicy simultaneously for remote opportunities.'
    },
    {
      question: 'What AI models do you use?',
      answer: 'Free users get OpenRouter (LLaMA 3.1). Pro users get Gemini 1.5 Flash for faster analysis. Master users unlock Groq (LLaMA 3.3) for premium AI features. Choose your provider on the AI Finder page.'
    },
    {
      question: 'Do you offer refunds?',
      answer: 'Yes, we offer a 30-day money-back guarantee for all paid plans. If you\'re not satisfied, contact us for a full refund.'
    },
  ]

  const handlePlanSelect = (plan) => {
    if (plan === 'Free') {
      // Go to login/signup for free plan
      onGetStarted?.()
    } else if (plan === 'Pro') {
      // Start free trial - go to login first, then activate trial
      onGetStarted?.('trial')
    } else if (plan === 'Master') {
      // Open LemonSqueezy checkout for master plan
      openCheckout('master_monthly')
    }
  }

  return (
    <div className="min-h-screen bg-dark-900 text-white overflow-x-hidden">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-xl bg-dark-900/80 border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-neon-cyan to-neon-purple flex items-center justify-center">
                <span className="text-lg">🎯</span>
              </div>
              <span className="text-xl font-semibold">
                JobHunt<span className="text-neon-cyan">AI</span>
              </span>
            </div>

            {/* Desktop Menu */}
            <div className="hidden md:flex items-center gap-8">
              <a href="#features" className="text-sm text-gray-400 hover:text-white transition-colors">Features</a>
              <a href="#pricing" className="text-sm text-gray-400 hover:text-white transition-colors">Pricing</a>
              <a href="#faq" className="text-sm text-gray-400 hover:text-white transition-colors">FAQ</a>
            </div>

            <div className="hidden md:flex items-center gap-4">
              <button
                onClick={() => onGetStarted?.()}
                className="text-sm text-gray-300 hover:text-white transition-colors"
              >
                Sign In
              </button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onGetStarted?.('trial')}
                className="px-5 py-2 bg-gradient-to-r from-neon-cyan to-neon-purple text-black text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity"
              >
                Start Free Trial
              </motion.button>
            </div>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-gray-400"
            >
              {mobileMenuOpen ? Icons.x : Icons.menu}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden border-t border-white/5"
            >
              <div className="px-4 py-4 space-y-4">
                <a href="#features" className="block text-gray-400 hover:text-white">Features</a>
                <a href="#pricing" className="block text-gray-400 hover:text-white">Pricing</a>
                <a href="#faq" className="block text-gray-400 hover:text-white">FAQ</a>
                <hr className="border-white/5" />
                <button onClick={() => onGetStarted?.()} className="block text-gray-300">Sign In</button>
                <button
                  onClick={() => onGetStarted?.('trial')}
                  className="w-full py-2 bg-gradient-to-r from-neon-cyan to-neon-purple text-black font-semibold rounded-lg"
                >
                  Start Free Trial
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 lg:pt-40 lg:pb-32 overflow-hidden">
        {/* Background Effects */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-neon-cyan/20 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-neon-purple/20 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto">
            {/* Badge */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 mb-8"
            >
              <span className="w-2 h-2 bg-neon-green rounded-full animate-pulse" />
              <span className="text-sm text-gray-300">Trusted by 10,000+ job seekers</span>
            </motion.div>

            {/* Heading */}
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-4xl sm:text-5xl lg:text-7xl font-bold leading-tight mb-6"
            >
              Land Your Dream Job
              <br />
              <span className="bg-gradient-to-r from-neon-cyan via-neon-purple to-neon-orange bg-clip-text text-transparent">
                10x Faster with AI
              </span>
            </motion.h1>

            {/* Subheading */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-lg lg:text-xl text-gray-400 max-w-2xl mx-auto mb-10"
            >
              The all-in-one job tracking platform with AI-powered tools. Save jobs with one click,
              generate cover letters instantly, and never miss a deadline.
            </motion.p>

            {/* CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12"
            >
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onGetStarted?.('trial')}
                className="px-8 py-4 bg-gradient-to-r from-neon-cyan to-neon-purple text-black font-semibold rounded-xl hover:opacity-90 transition-opacity flex items-center gap-2 w-full sm:w-auto justify-center"
              >
                Start Free Trial
                {Icons.arrow}
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="px-8 py-4 bg-white/5 border border-white/10 text-white font-semibold rounded-xl hover:bg-white/10 transition-colors flex items-center gap-2 w-full sm:w-auto justify-center"
              >
                {Icons.play}
                Watch Demo
              </motion.button>
            </motion.div>

            {/* Social Proof */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="flex flex-wrap items-center justify-center gap-6 text-sm text-gray-500"
            >
              <span className="flex items-center gap-2">
                <span className="text-neon-cyan">{Icons.linkedin}</span>
                LinkedIn
              </span>
              <span className="flex items-center gap-2">
                <span className="text-neon-purple">{Icons.indeed}</span>
                Indeed
              </span>
              <span className="flex items-center gap-2">
                <span className="text-neon-green">{Icons.glassdoor}</span>
                Glassdoor
              </span>
              <span className="text-gray-600">& more...</span>
            </motion.div>
          </div>

          {/* Hero Image/Stats */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="mt-16 lg:mt-24"
          >
            <div className="relative rounded-2xl border border-white/10 bg-white/[0.02] p-4 lg:p-8 backdrop-blur-xl overflow-hidden">
              {/* Stats Bar */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-8">
                <div className="text-center p-4">
                  <div className="text-3xl lg:text-4xl font-bold text-neon-cyan mb-1">
                    <Counter end={10000} suffix="+" />
                  </div>
                  <div className="text-sm text-gray-400">Active Users</div>
                </div>
                <div className="text-center p-4">
                  <div className="text-3xl lg:text-4xl font-bold text-neon-purple mb-1">
                    <Counter end={50000} suffix="+" />
                  </div>
                  <div className="text-sm text-gray-400">Jobs Tracked</div>
                </div>
                <div className="text-center p-4">
                  <div className="text-3xl lg:text-4xl font-bold text-neon-green mb-1">
                    <Counter end={85} suffix="%" />
                  </div>
                  <div className="text-sm text-gray-400">Success Rate</div>
                </div>
                <div className="text-center p-4">
                  <div className="text-3xl lg:text-4xl font-bold text-neon-orange mb-1">
                    4.9<span className="text-lg text-yellow-400 ml-1">★</span>
                  </div>
                  <div className="text-sm text-gray-400">User Rating</div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Logos Section */}
      <section className="py-12 border-y border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-center text-sm text-gray-500 mb-8">Our users have landed jobs at</p>
          <div className="flex flex-wrap items-center justify-center gap-8 lg:gap-16 opacity-50">
            {['Google', 'Meta', 'Amazon', 'Apple', 'Microsoft', 'Netflix'].map((company) => (
              <span key={company} className="text-xl lg:text-2xl font-bold text-gray-400">{company}</span>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 lg:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <motion.span
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              className="text-neon-cyan text-sm font-semibold tracking-wider uppercase"
            >
              Features
            </motion.span>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-3xl lg:text-5xl font-bold mt-4 mb-6"
            >
              Everything You Need to
              <br />
              <span className="bg-gradient-to-r from-neon-cyan to-neon-purple bg-clip-text text-transparent">
                Ace Your Job Search
              </span>
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-gray-400 text-lg"
            >
              Powerful tools designed to help you track, organize, and succeed in your job hunt.
            </motion.p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, i) => (
              <FeatureCard key={i} {...feature} delay={i * 0.1} />
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 lg:py-32 bg-white/[0.01]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-neon-purple text-sm font-semibold tracking-wider uppercase">How It Works</span>
            <h2 className="text-3xl lg:text-5xl font-bold mt-4 mb-6">
              3 Simple Steps to
              <br />
              <span className="bg-gradient-to-r from-neon-purple to-neon-orange bg-clip-text text-transparent">
                Your Dream Job
              </span>
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8 lg:gap-12">
            {[
              { step: '01', title: 'Install Extension', desc: 'Add our Chrome extension and connect your account in seconds.' },
              { step: '02', title: 'Save Jobs', desc: 'Browse job sites normally. Click to save any job with all details auto-filled.' },
              { step: '03', title: 'Track & Apply', desc: 'Use AI tools to analyze, write cover letters, and track your progress.' },
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.2 }}
                className="text-center"
              >
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-neon-purple/20 to-neon-orange/20 flex items-center justify-center mx-auto mb-6">
                  <span className="text-2xl font-bold bg-gradient-to-r from-neon-purple to-neon-orange bg-clip-text text-transparent">
                    {item.step}
                  </span>
                </div>
                <h3 className="text-xl font-semibold text-white mb-3">{item.title}</h3>
                <p className="text-gray-400">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 lg:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="text-neon-green text-sm font-semibold tracking-wider uppercase">Pricing</span>
            <h2 className="text-3xl lg:text-5xl font-bold mt-4 mb-6">
              Simple, Transparent
              <br />
              <span className="bg-gradient-to-r from-neon-green to-neon-cyan bg-clip-text text-transparent">
                Pricing
              </span>
            </h2>
            <p className="text-gray-400 text-lg mb-8">
              Start free, upgrade when you're ready. No hidden fees.
            </p>

            {/* Billing Toggle */}
            <div className="inline-flex items-center gap-4 p-1 bg-white/5 rounded-xl">
              <button
                onClick={() => setBillingPeriod('monthly')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  billingPeriod === 'monthly' ? 'bg-white/10 text-white' : 'text-gray-400'
                }`}
              >
                Monthly
              </button>
              <button
                onClick={() => setBillingPeriod('yearly')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  billingPeriod === 'yearly' ? 'bg-white/10 text-white' : 'text-gray-400'
                }`}
              >
                Yearly
                <span className="ml-2 text-xs text-neon-green">Save 22%</span>
              </button>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6 lg:gap-8 max-w-5xl mx-auto">
            {pricingPlans.map((plan, i) => (
              <PricingCard key={i} {...plan} onSelect={handlePlanSelect} />
            ))}
          </div>

          <p className="text-center text-sm text-gray-500 mt-8">
            30-day money-back guarantee • Cancel anytime • No credit card required for free trial
          </p>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 lg:py-32 bg-white/[0.01]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-neon-orange text-sm font-semibold tracking-wider uppercase">Testimonials</span>
            <h2 className="text-3xl lg:text-5xl font-bold mt-4 mb-6">
              Loved by
              <br />
              <span className="bg-gradient-to-r from-neon-orange to-neon-cyan bg-clip-text text-transparent">
                Job Seekers
              </span>
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {testimonials.map((t, i) => (
              <TestimonialCard key={i} {...t} />
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-20 lg:py-32">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="text-neon-cyan text-sm font-semibold tracking-wider uppercase">FAQ</span>
            <h2 className="text-3xl lg:text-5xl font-bold mt-4">
              Frequently Asked
              <br />
              <span className="bg-gradient-to-r from-neon-cyan to-neon-purple bg-clip-text text-transparent">
                Questions
              </span>
            </h2>
          </div>

          <div className="border-t border-white/5">
            {faqs.map((faq, i) => (
              <FAQItem
                key={i}
                {...faq}
                isOpen={openFAQ === i}
                onClick={() => setOpenFAQ(openFAQ === i ? -1 : i)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 lg:py-32">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="relative rounded-3xl p-8 lg:p-16 bg-gradient-to-br from-neon-cyan/10 via-neon-purple/10 to-neon-orange/10 border border-white/10 overflow-hidden"
          >
            {/* Background Glow */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-96 bg-neon-cyan/20 rounded-full blur-3xl" />
            </div>

            <div className="relative">
              <h2 className="text-3xl lg:text-5xl font-bold mb-6">
                Ready to Land Your
                <br />
                <span className="bg-gradient-to-r from-neon-cyan via-neon-purple to-neon-orange bg-clip-text text-transparent">
                  Dream Job?
                </span>
              </h2>
              <p className="text-gray-400 text-lg mb-8 max-w-xl mx-auto">
                Join thousands of job seekers who are tracking smarter, applying faster, and getting hired.
              </p>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onGetStarted?.('trial')}
                className="px-8 py-4 bg-gradient-to-r from-neon-cyan to-neon-purple text-black font-semibold rounded-xl hover:opacity-90 transition-opacity text-lg"
              >
                Start Your Free Trial
              </motion.button>
              <p className="text-sm text-gray-500 mt-4">
                No credit card required • 7-day free trial • Cancel anytime
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-neon-cyan to-neon-purple flex items-center justify-center">
                <span className="text-lg">🎯</span>
              </div>
              <span className="text-xl font-semibold">
                JobHunt<span className="text-neon-cyan">AI</span>
              </span>
            </div>

            <div className="flex items-center gap-8 text-sm text-gray-400">
              <a href="#" className="hover:text-white transition-colors">Privacy</a>
              <a href="#" className="hover:text-white transition-colors">Terms</a>
              <a href="#" className="hover:text-white transition-colors">Support</a>
              <a href="https://github.com/bazedgul/jobhunt-ai" target="_blank" rel="noopener" className="hover:text-white transition-colors">GitHub</a>
            </div>

            <p className="text-sm text-gray-500">
              © 2025 JobHunt AI. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default LandingPage
