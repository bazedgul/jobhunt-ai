-- =====================================================
-- FIX ALL ISSUES - VERSION 2
-- =====================================================

-- =====================================================
-- FIX 1: user_profiles missing columns
-- =====================================================
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS onboarding_complete BOOLEAN DEFAULT false;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS photo_url TEXT;

-- =====================================================
-- FIX 2: Make email nullable in user_subscriptions OR add it
-- =====================================================
DO $$
BEGIN
  -- Try to make email nullable if column exists
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_subscriptions' AND column_name = 'email'
  ) THEN
    ALTER TABLE user_subscriptions ALTER COLUMN email DROP NOT NULL;
  END IF;
EXCEPTION
  WHEN others THEN
    RAISE NOTICE 'Could not modify email column: %', SQLERRM;
END $$;

-- =====================================================
-- FIX 3: Fix foreign key on user_subscriptions
-- =====================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'user_subscriptions_user_id_fkey'
    AND table_name = 'user_subscriptions'
  ) THEN
    ALTER TABLE user_subscriptions DROP CONSTRAINT user_subscriptions_user_id_fkey;
  END IF;

  ALTER TABLE user_subscriptions
    ADD CONSTRAINT user_subscriptions_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
EXCEPTION
  WHEN others THEN
    RAISE NOTICE 'Could not fix user_subscriptions FK: %', SQLERRM;
END $$;

-- =====================================================
-- FIX 4: Create user_roles table if not exists
-- =====================================================
CREATE TABLE IF NOT EXISTS user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'user' CHECK (role IN ('user', 'admin', 'super_admin')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users_read_own_role" ON user_roles;
DROP POLICY IF EXISTS "users_insert_own_role" ON user_roles;

CREATE POLICY "users_read_own_role" ON user_roles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "users_insert_own_role" ON user_roles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- =====================================================
-- FIX 5: user_subscriptions RLS policies
-- =====================================================
ALTER TABLE user_subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users_read_own_subscription" ON user_subscriptions;
DROP POLICY IF EXISTS "users_insert_own_subscription" ON user_subscriptions;
DROP POLICY IF EXISTS "users_update_own_subscription" ON user_subscriptions;

CREATE POLICY "users_read_own_subscription" ON user_subscriptions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "users_insert_own_subscription" ON user_subscriptions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "users_update_own_subscription" ON user_subscriptions FOR UPDATE
  USING (auth.uid() = user_id);

-- =====================================================
-- FIX 6: user_profiles RLS policies
-- =====================================================
DROP POLICY IF EXISTS "profiles_select" ON user_profiles;
DROP POLICY IF EXISTS "profiles_insert" ON user_profiles;
DROP POLICY IF EXISTS "profiles_update" ON user_profiles;

CREATE POLICY "profiles_select" ON user_profiles FOR SELECT USING (true);
CREATE POLICY "profiles_insert" ON user_profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "profiles_update" ON user_profiles FOR UPDATE USING (auth.uid() = user_id);

-- =====================================================
-- FIX 7: Update handle_new_user function
-- =====================================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Create user profile
  INSERT INTO user_profiles (user_id, email, full_name, onboarding_complete)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    false
  )
  ON CONFLICT (user_id) DO UPDATE SET
    email = EXCLUDED.email,
    updated_at = NOW();

  -- Create default subscription (with email if column exists)
  BEGIN
    INSERT INTO user_subscriptions (user_id, email, plan, status)
    VALUES (NEW.id, NEW.email, 'free', 'active')
    ON CONFLICT (user_id) DO NOTHING;
  EXCEPTION
    WHEN undefined_column THEN
      INSERT INTO user_subscriptions (user_id, plan, status)
      VALUES (NEW.id, 'free', 'active')
      ON CONFLICT (user_id) DO NOTHING;
  END;

  -- Create default role
  INSERT INTO user_roles (user_id, role)
  VALUES (NEW.id, 'user')
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- =====================================================
-- FIX 8: Create records for existing users
-- =====================================================

-- Create profiles for existing users
INSERT INTO user_profiles (user_id, email, full_name, onboarding_complete)
SELECT id, email, COALESCE(raw_user_meta_data->>'full_name', split_part(email, '@', 1)), true
FROM auth.users
ON CONFLICT (user_id) DO UPDATE SET
  email = EXCLUDED.email,
  updated_at = NOW();

-- Create subscriptions for existing users (with email)
INSERT INTO user_subscriptions (user_id, email, plan, status)
SELECT id, email, 'free', 'active'
FROM auth.users
ON CONFLICT (user_id) DO NOTHING;

-- Create roles for existing users
INSERT INTO user_roles (user_id, role)
SELECT id, 'user'
FROM auth.users
ON CONFLICT (user_id) DO NOTHING;

-- =====================================================
-- DONE!
-- =====================================================
