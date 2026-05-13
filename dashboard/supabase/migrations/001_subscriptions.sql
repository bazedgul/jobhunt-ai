-- =============================================
-- SUBSCRIPTIONS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS public.user_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  plan TEXT NOT NULL DEFAULT 'free', -- 'free', 'pro', 'master'
  status TEXT NOT NULL DEFAULT 'active', -- 'active', 'trial', 'expired', 'cancelled'

  -- LemonSqueezy data
  lemon_customer_id TEXT,
  lemon_subscription_id TEXT,
  lemon_order_id TEXT,
  lemon_product_id TEXT,
  lemon_variant_id TEXT,

  -- Dates
  trial_ends_at TIMESTAMPTZ,
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,

  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(user_id)
);

-- =============================================
-- ACTIVITY LOGS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  user_email TEXT,
  action TEXT NOT NULL, -- 'signup', 'login', 'upgrade', 'downgrade', 'feature_used', etc.
  details JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- INDEXES
-- =============================================
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON public.user_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_email ON public.user_subscriptions(email);
CREATE INDEX IF NOT EXISTS idx_subscriptions_plan ON public.user_subscriptions(plan);
CREATE INDEX IF NOT EXISTS idx_activity_logs_user_id ON public.activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_action ON public.activity_logs(action);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON public.activity_logs(created_at DESC);

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================
ALTER TABLE public.user_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Users can read their own subscription
CREATE POLICY "Users can view own subscription" ON public.user_subscriptions
  FOR SELECT USING (auth.uid() = user_id);

-- Super admins can do everything
CREATE POLICY "Super admins full access to subscriptions" ON public.user_subscriptions
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND auth.users.raw_user_meta_data->>'is_super_admin' = 'true'
    )
  );

CREATE POLICY "Super admins full access to logs" ON public.activity_logs
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND auth.users.raw_user_meta_data->>'is_super_admin' = 'true'
    )
  );

-- =============================================
-- FUNCTION: Update subscription
-- =============================================
CREATE OR REPLACE FUNCTION update_user_subscription(
  p_user_id UUID,
  p_plan TEXT,
  p_status TEXT DEFAULT 'active'
)
RETURNS void AS $$
BEGIN
  INSERT INTO public.user_subscriptions (user_id, email, plan, status, updated_at)
  SELECT p_user_id, email, p_plan, p_status, NOW()
  FROM auth.users WHERE id = p_user_id
  ON CONFLICT (user_id)
  DO UPDATE SET
    plan = p_plan,
    status = p_status,
    updated_at = NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================
-- FUNCTION: Log activity
-- =============================================
CREATE OR REPLACE FUNCTION log_activity(
  p_user_id UUID,
  p_action TEXT,
  p_details JSONB DEFAULT NULL
)
RETURNS void AS $$
BEGIN
  INSERT INTO public.activity_logs (user_id, user_email, action, details)
  SELECT p_user_id, email, p_action, p_details
  FROM auth.users WHERE id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
