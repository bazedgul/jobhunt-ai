# LemonSqueezy Webhook Setup Guide

## Step 1: Deploy the Edge Function

First, install Supabase CLI if not already installed:
```bash
npm install -g supabase
```

Login to Supabase:
```bash
supabase login
```

Link your project:
```bash
cd dashboard
supabase link --project-ref xcyyyowmsyaljrywacra
```

Deploy the webhook function:
```bash
supabase functions deploy lemon-webhook
```

Your webhook URL will be:
```
https://xcyyyowmsyaljrywacra.supabase.co/functions/v1/lemon-webhook
```

## Step 2: Configure LemonSqueezy Webhook

1. Go to https://app.lemonsqueezy.com/settings/webhooks
2. Click "Add Webhook"
3. Enter the following:
   - **URL**: `https://xcyyyowmsyaljrywacra.supabase.co/functions/v1/lemon-webhook`
   - **Secret**: Generate a secure secret (save this for Step 3)
   - **Events**: Select all of these:
     - `order_created`
     - `subscription_created`
     - `subscription_updated`
     - `subscription_cancelled`
     - `subscription_expired`
     - `subscription_payment_success`
     - `subscription_payment_failed`
4. Click "Save"

## Step 3: Add Webhook Secret to Supabase

1. Go to Supabase Dashboard > Settings > Edge Functions
2. Add a new secret:
   - **Name**: `LEMON_WEBHOOK_SECRET`
   - **Value**: (the secret you generated in Step 2)

Or via CLI:
```bash
supabase secrets set LEMON_WEBHOOK_SECRET=your_secret_here
```

## Step 4: Test the Webhook

1. In LemonSqueezy webhook settings, click "Send Test"
2. Check Supabase Edge Function logs for the response
3. Make a test purchase to verify the full flow

## How It Works

1. User clicks "Upgrade" in the app
2. Opens LemonSqueezy checkout with their email pre-filled
3. User completes payment
4. LemonSqueezy sends webhook to your Edge Function
5. Edge Function finds the user by email in Supabase
6. Updates `user_subscriptions` table with new plan
7. User refreshes app and sees their new plan

## Manual Subscription Management

If webhooks fail or need manual override:
1. Go to Admin Panel in the app
2. Search for the user
3. Click "Manage" and select new plan
4. Changes apply immediately

## Troubleshooting

### Webhook not receiving events
- Check LemonSqueezy webhook logs for errors
- Verify the webhook URL is correct
- Ensure Edge Function is deployed

### User not found in webhook
- User must sign up BEFORE making a purchase
- Email in LemonSqueezy checkout must match user's email in Supabase
- Check `activity_logs` table for `webhook_user_not_found` entries

### Subscription not updating
- Check Supabase Edge Function logs
- Verify RLS policies allow Edge Function to update tables
- The Edge Function uses service role key which bypasses RLS
