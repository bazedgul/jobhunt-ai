// Supabase Edge Function: Send Invite Email via Resend
// Deploy: supabase functions deploy send-invite-email --no-verify-jwt

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface InviteEmailRequest {
  email: string
  orgName: string
  inviteLink: string
  inviterName?: string
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Check API key
    if (!RESEND_API_KEY) {
      console.error('RESEND_API_KEY not configured')
      return new Response(
        JSON.stringify({ success: false, error: 'Email service not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Parse request
    const { email, orgName, inviteLink, inviterName }: InviteEmailRequest = await req.json()

    // Validate
    if (!email || !orgName || !inviteLink) {
      return new Response(
        JSON.stringify({ success: false, error: 'Missing required fields' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Generate email HTML
    const htmlContent = generateInviteEmailHtml(orgName, inviteLink, inviterName)
    const textContent = generateInviteEmailText(orgName, inviteLink, inviterName)

    // Send via Resend
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'JobHunt AI <noreply@jobhuntai.com>',
        to: [email],
        subject: `${inviterName || 'Someone'} invited you to join ${orgName} on JobHunt AI`,
        html: htmlContent,
        text: textContent,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      console.error('Resend API error:', data)
      return new Response(
        JSON.stringify({ success: false, error: data.message || 'Failed to send email' }),
        { status: response.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('Email sent successfully:', data.id)

    return new Response(
      JSON.stringify({ success: true, messageId: data.id }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Error:', error)
    return new Response(
      JSON.stringify({ success: false, error: error.message || 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

function generateInviteEmailHtml(orgName: string, inviteLink: string, inviterName?: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>You're Invited to ${orgName}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0a0a0f; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #0a0a0f; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="100%" max-width="600" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #111118; border-radius: 16px; overflow: hidden; border: 1px solid rgba(255,255,255,0.1);">
          <!-- Header -->
          <tr>
            <td style="padding: 32px 32px 24px; text-align: center; border-bottom: 1px solid rgba(255,255,255,0.1);">
              <h1 style="margin: 0; font-size: 24px; font-weight: 600;">
                <span style="color: #ffffff;">JobHunt</span><span style="color: #00ffd5;">AI</span>
              </h1>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding: 40px 32px;">
              <h2 style="margin: 0 0 16px; color: #ffffff; font-size: 22px; font-weight: 600; text-align: center;">
                You're Invited!
              </h2>

              <p style="margin: 0 0 24px; color: #a0a0a0; font-size: 16px; line-height: 1.6; text-align: center;">
                ${inviterName ? `<strong style="color: #ffffff;">${inviterName}</strong> has invited you` : 'You have been invited'} to join <strong style="color: #00ffd5;">${orgName}</strong> on JobHunt AI.
              </p>

              <p style="margin: 0 0 32px; color: #a0a0a0; font-size: 14px; line-height: 1.6; text-align: center;">
                Join your team to collaborate on job hunting, share opportunities, and track your progress together.
              </p>

              <!-- CTA Button -->
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center">
                    <a href="${inviteLink}" style="display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, #00ffd5 0%, #00d4aa 100%); color: #000000; font-size: 16px; font-weight: 600; text-decoration: none; border-radius: 8px;">
                      Accept Invitation
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin: 32px 0 0; color: #666666; font-size: 13px; line-height: 1.5; text-align: center;">
                Or copy and paste this link in your browser:<br>
                <a href="${inviteLink}" style="color: #00ffd5; word-break: break-all;">${inviteLink}</a>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 24px 32px; background-color: rgba(0,0,0,0.3); border-top: 1px solid rgba(255,255,255,0.1);">
              <p style="margin: 0; color: #666666; font-size: 12px; text-align: center;">
                This invitation link will expire in 7 days.<br>
                If you didn't expect this invitation, you can safely ignore this email.
              </p>
            </td>
          </tr>
        </table>

        <p style="margin: 24px 0 0; color: #444444; font-size: 11px; text-align: center;">
          &copy; ${new Date().getFullYear()} JobHunt AI. All rights reserved.
        </p>
      </td>
    </tr>
  </table>
</body>
</html>
`
}

function generateInviteEmailText(orgName: string, inviteLink: string, inviterName?: string): string {
  return `
You're Invited to ${orgName}!

${inviterName ? `${inviterName} has invited you` : 'You have been invited'} to join ${orgName} on JobHunt AI.

Join your team to collaborate on job hunting, share opportunities, and track your progress together.

Accept your invitation by clicking this link:
${inviteLink}

This invitation link will expire in 7 days.

If you didn't expect this invitation, you can safely ignore this email.

---
JobHunt AI
`.trim()
}
