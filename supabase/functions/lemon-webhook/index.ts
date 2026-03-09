// Supabase Edge Function for LemonSqueezy Webhooks
// Deploy: supabase functions deploy lemon-webhook

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { crypto } from 'https://deno.land/std@0.168.0/crypto/mod.ts'

const supabaseUrl = Deno.env.get('SUPABASE_URL')!
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const webhookSecret = Deno.env.get('LEMON_WEBHOOK_SECRET')!

// Create admin client (bypasses RLS)
const supabase = createClient(supabaseUrl, supabaseServiceKey)

// Verify LemonSqueezy webhook signature
async function verifySignature(payload: string, signature: string): Promise<boolean> {
  if (!webhookSecret) {
    console.warn('No webhook secret configured, skipping verification')
    return true
  }

  try {
    const encoder = new TextEncoder()
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(webhookSecret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    )

    const signed = await crypto.subtle.sign(
      'HMAC',
      key,
      encoder.encode(payload)
    )

    const expectedSignature = Array.from(new Uint8Array(signed))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')

    return signature === expectedSignature
  } catch (error) {
    console.error('Signature verification error:', error)
    return false
  }
}

// Map LemonSqueezy variant to plan
function getPlanFromVariant(variantId: string, productName: string): string {
  // Check product name for plan type
  const name = productName.toLowerCase()
  if (name.includes('master')) return 'master'
  if (name.includes('pro')) return 'pro'
  return 'free'
}

serve(async (req: Request) => {
  // Only allow POST
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 })
  }

  try {
    const payload = await req.text()
    const signature = req.headers.get('x-signature') || ''

    // Verify webhook signature (optional but recommended)
    // const isValid = await verifySignature(payload, signature)
    // if (!isValid) {
    //   return new Response('Invalid signature', { status: 401 })
    // }

    const event = JSON.parse(payload)
    const eventName = event.meta?.event_name
    const data = event.data?.attributes

    console.log(`Received event: ${eventName}`)
    console.log('Event data:', JSON.stringify(data, null, 2))

    // Get customer email
    const email = data?.user_email || event.meta?.custom_data?.email
    if (!email) {
      console.error('No email found in webhook')
      return new Response('No email found', { status: 400 })
    }

    // Find user by email
    const { data: users, error: userError } = await supabase
      .from('auth.users')
      .select('id')
      .eq('email', email)
      .limit(1)

    // Alternative: use auth admin API
    const { data: authData } = await supabase.auth.admin.listUsers()
    const user = authData?.users?.find(u => u.email === email)

    if (!user) {
      console.error(`User not found for email: ${email}`)
      // Log the event for manual processing
      await supabase.from('activity_logs').insert({
        action: 'webhook_user_not_found',
        details: { email, event_name: eventName, data }
      })
      return new Response('User not found', { status: 404 })
    }

    const userId = user.id

    // Handle different events
    switch (eventName) {
      case 'order_created':
      case 'subscription_created': {
        const plan = getPlanFromVariant(
          data?.variant_id?.toString() || '',
          data?.product_name || data?.first_order_item?.product_name || ''
        )

        // Update subscription
        await supabase.from('user_subscriptions').upsert({
          user_id: userId,
          email: email,
          plan: plan,
          status: 'active',
          lemon_customer_id: data?.customer_id?.toString(),
          lemon_subscription_id: data?.id?.toString(),
          lemon_order_id: data?.order_id?.toString() || data?.first_order_item?.order_id?.toString(),
          lemon_product_id: data?.product_id?.toString() || data?.first_order_item?.product_id?.toString(),
          lemon_variant_id: data?.variant_id?.toString() || data?.first_order_item?.variant_id?.toString(),
          current_period_start: data?.created_at,
          current_period_end: data?.renews_at,
          updated_at: new Date().toISOString()
        }, { onConflict: 'user_id' })

        // Log activity
        await supabase.from('activity_logs').insert({
          user_id: userId,
          user_email: email,
          action: 'subscription_activated',
          details: { plan, event_name: eventName }
        })

        console.log(`Subscription activated: ${email} -> ${plan}`)
        break
      }

      case 'subscription_updated': {
        const plan = getPlanFromVariant(
          data?.variant_id?.toString() || '',
          data?.product_name || ''
        )
        const status = data?.status === 'active' ? 'active' :
                       data?.status === 'cancelled' ? 'cancelled' :
                       data?.status === 'expired' ? 'expired' : 'active'

        await supabase.from('user_subscriptions').update({
          plan: plan,
          status: status,
          current_period_end: data?.renews_at,
          updated_at: new Date().toISOString()
        }).eq('user_id', userId)

        await supabase.from('activity_logs').insert({
          user_id: userId,
          user_email: email,
          action: 'subscription_updated',
          details: { plan, status, event_name: eventName }
        })

        console.log(`Subscription updated: ${email} -> ${plan} (${status})`)
        break
      }

      case 'subscription_cancelled': {
        await supabase.from('user_subscriptions').update({
          status: 'cancelled',
          cancelled_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }).eq('user_id', userId)

        await supabase.from('activity_logs').insert({
          user_id: userId,
          user_email: email,
          action: 'subscription_cancelled',
          details: { event_name: eventName }
        })

        console.log(`Subscription cancelled: ${email}`)
        break
      }

      case 'subscription_expired': {
        await supabase.from('user_subscriptions').update({
          status: 'expired',
          updated_at: new Date().toISOString()
        }).eq('user_id', userId)

        await supabase.from('activity_logs').insert({
          user_id: userId,
          user_email: email,
          action: 'subscription_expired',
          details: { event_name: eventName }
        })

        console.log(`Subscription expired: ${email}`)
        break
      }

      case 'subscription_payment_success': {
        // Renew subscription
        await supabase.from('user_subscriptions').update({
          status: 'active',
          current_period_end: data?.renews_at,
          updated_at: new Date().toISOString()
        }).eq('user_id', userId)

        await supabase.from('activity_logs').insert({
          user_id: userId,
          user_email: email,
          action: 'payment_success',
          details: { event_name: eventName }
        })

        console.log(`Payment success: ${email}`)
        break
      }

      case 'subscription_payment_failed': {
        await supabase.from('activity_logs').insert({
          user_id: userId,
          user_email: email,
          action: 'payment_failed',
          details: { event_name: eventName }
        })

        console.log(`Payment failed: ${email}`)
        break
      }

      default:
        console.log(`Unhandled event: ${eventName}`)
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })

  } catch (error) {
    console.error('Webhook error:', error)
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }
})
