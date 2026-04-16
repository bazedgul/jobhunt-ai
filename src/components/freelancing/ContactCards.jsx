/**
 * Contact Cards Component
 * Beautiful UI for displaying secondary contacts & social media
 */

import { useState } from 'react'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'

const Icons = {
  mail: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
      <polyline points="22,6 12,13 2,6"/>
    </svg>
  ),
  phone: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
    </svg>
  ),
  copy: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
    </svg>
  ),
  check: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  externalLink: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
      <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
    </svg>
  ),
  facebook: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
    </svg>
  ),
  instagram: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
    </svg>
  ),
  twitter: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
    </svg>
  ),
  linkedin: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
    </svg>
  ),
  youtube: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
    </svg>
  ),
  tiktok: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>
    </svg>
  ),
}

// Social media config
const SOCIAL_CONFIG = {
  facebook: { icon: Icons.facebook, color: 'bg-blue-600', hoverColor: 'hover:bg-blue-500', label: 'Facebook' },
  instagram: { icon: Icons.instagram, color: 'bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400', hoverColor: 'hover:opacity-90', label: 'Instagram' },
  twitter: { icon: Icons.twitter, color: 'bg-black', hoverColor: 'hover:bg-gray-800', label: 'X / Twitter' },
  linkedin: { icon: Icons.linkedin, color: 'bg-blue-700', hoverColor: 'hover:bg-blue-600', label: 'LinkedIn' },
  youtube: { icon: Icons.youtube, color: 'bg-red-600', hoverColor: 'hover:bg-red-500', label: 'YouTube' },
  tiktok: { icon: Icons.tiktok, color: 'bg-black', hoverColor: 'hover:bg-gray-800', label: 'TikTok' },
}

// Copy to clipboard helper
const copyToClipboard = (text, label) => {
  navigator.clipboard.writeText(text)
  toast.success(`${label} copied!`)
}

/**
 * Single Contact Card
 */
function ContactCard({ type, value, isPrimary = false }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = (e) => {
    e.preventDefault()
    e.stopPropagation()
    navigator.clipboard.writeText(value)
    setCopied(true)
    toast.success('Copied!')
    setTimeout(() => setCopied(false), 2000)
  }

  const handleClick = () => {
    if (type === 'email') {
      window.location.href = `mailto:${value}`
    } else if (type === 'phone') {
      window.location.href = `tel:${value}`
    }
  }

  const isEmail = type === 'email'
  const icon = isEmail ? Icons.mail : Icons.phone
  const bgColor = isEmail ? 'from-green-500/10 to-emerald-500/10' : 'from-blue-500/10 to-cyan-500/10'
  const borderColor = isEmail ? 'border-green-500/20 hover:border-green-500/40' : 'border-blue-500/20 hover:border-blue-500/40'
  const iconColor = isEmail ? 'text-green-400' : 'text-blue-400'
  const labelColor = isEmail ? 'text-green-400/70' : 'text-blue-400/70'

  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={handleClick}
      className={`relative group w-full p-3 rounded-xl bg-gradient-to-br ${bgColor} border ${borderColor} transition-all text-left`}
    >
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg bg-white/10 ${iconColor}`}>
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className={`text-xs ${labelColor}`}>
              {isPrimary ? 'Primary' : 'Secondary'} {isEmail ? 'Email' : 'Phone'}
            </span>
            {isPrimary && (
              <span className="px-1.5 py-0.5 rounded text-[10px] bg-white/10 text-white/70">
                MAIN
              </span>
            )}
          </div>
          <p className="text-white text-sm font-medium truncate">{value}</p>
        </div>
        <button
          onClick={handleCopy}
          className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors opacity-0 group-hover:opacity-100"
          title="Copy"
        >
          {copied ? Icons.check : Icons.copy}
        </button>
      </div>
    </motion.button>
  )
}

/**
 * Social Media Card
 */
function SocialCard({ platform, url }) {
  const config = SOCIAL_CONFIG[platform]
  if (!config || !url) return null

  return (
    <motion.a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      className={`flex items-center gap-2 px-4 py-2.5 rounded-xl ${config.color} ${config.hoverColor} text-white text-sm font-medium transition-all shadow-lg`}
    >
      {config.icon}
      <span>{config.label}</span>
      <span className="ml-auto opacity-70">{Icons.externalLink}</span>
    </motion.a>
  )
}

/**
 * Main Contact Cards Component
 */
export default function ContactCards({ contactData, primaryEmail, primaryPhone }) {
  if (!contactData) return null

  const { emails = [], phones = [], social = {} } = contactData

  // Filter out primary from secondary lists
  const secondaryEmails = emails.filter(e => e !== primaryEmail)
  const secondaryPhones = phones.filter(p => p !== primaryPhone)
  const socialLinks = Object.entries(social).filter(([_, url]) => url)

  const hasSecondaryContacts = secondaryEmails.length > 0 || secondaryPhones.length > 0
  const hasSocialLinks = socialLinks.length > 0

  if (!hasSecondaryContacts && !hasSocialLinks) return null

  return (
    <div className="space-y-4">
      {/* Secondary Contacts */}
      {hasSecondaryContacts && (
        <div>
          <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
            Other Contact Info
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {secondaryEmails.map((email, i) => (
              <ContactCard key={`email-${i}`} type="email" value={email} />
            ))}
            {secondaryPhones.map((phone, i) => (
              <ContactCard key={`phone-${i}`} type="phone" value={phone} />
            ))}
          </div>
        </div>
      )}

      {/* Social Media */}
      {hasSocialLinks && (
        <div>
          <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
            Social Media
          </h4>
          <div className="flex flex-wrap gap-2">
            {socialLinks.map(([platform, url]) => (
              <SocialCard key={platform} platform={platform} url={url} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Parse contact data from notes (for backward compatibility)
 */
export function parseContactDataFromNotes(notes) {
  if (!notes) return null

  const data = {
    emails: [],
    phones: [],
    social: {}
  }

  // Try to find JSON data marker
  const jsonMatch = notes.match(/<!--CONTACT_DATA:(.*?)-->/)
  if (jsonMatch) {
    try {
      return JSON.parse(jsonMatch[1])
    } catch (e) {
      // Fall through to regex parsing
    }
  }

  // Parse "Other Emails:" section
  const emailMatch = notes.match(/Other Emails?:\s*([^\n]+)/i)
  if (emailMatch) {
    data.emails = emailMatch[1].split(',').map(e => e.trim()).filter(Boolean)
  }

  // Parse "Other Phones:" section
  const phoneMatch = notes.match(/Other Phones?:\s*([^\n]+)/i)
  if (phoneMatch) {
    data.phones = phoneMatch[1].split(',').map(p => p.trim()).filter(Boolean)
  }

  // Parse social media links
  const socialPatterns = {
    facebook: /Facebook:\s*(https?:\/\/[^\s\n]+)/i,
    instagram: /Instagram:\s*(https?:\/\/[^\s\n]+)/i,
    twitter: /(?:Twitter|X):\s*(https?:\/\/[^\s\n]+)/i,
    linkedin: /LinkedIn:\s*(https?:\/\/[^\s\n]+)/i,
    youtube: /YouTube:\s*(https?:\/\/[^\s\n]+)/i,
    tiktok: /TikTok:\s*(https?:\/\/[^\s\n]+)/i,
  }

  for (const [platform, pattern] of Object.entries(socialPatterns)) {
    const match = notes.match(pattern)
    if (match) {
      data.social[platform] = match[1]
    }
  }

  return data
}
