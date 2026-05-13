// Email Service - Uses Supabase Edge Function to send emails via Resend
import { supabase } from './supabase'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

/**
 * Send an invite email to a user via Edge Function
 * @param {string} email - Recipient email address
 * @param {string} orgName - Name of the organization
 * @param {string} inviteLink - Full URL to accept the invite
 * @param {string} inviterName - Name of the person who sent the invite
 * @returns {Promise<{success: boolean, error?: string}>}
 */
export async function sendInviteEmail(email, orgName, inviteLink, inviterName) {
  if (!SUPABASE_URL) {
    console.warn('Supabase URL not configured')
    return { success: false, error: 'Email service not configured' }
  }

  try {
    // Use anon key for edge function (deployed with --no-verify-jwt)
    const response = await fetch(`${SUPABASE_URL}/functions/v1/send-invite-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({
        email,
        orgName,
        inviteLink,
        inviterName,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      console.error('Edge function error:', data)
      return { success: false, error: data.error || 'Failed to send email' }
    }

    return { success: true, messageId: data.messageId }
  } catch (error) {
    console.error('Email send error:', error)
    return { success: false, error: error.message || 'Failed to send email' }
  }
}

export default {
  sendInviteEmail,
}
