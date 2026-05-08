-- =====================================================
-- FIX ALL - VERSION 3 (email columns fix)
-- =====================================================

-- =====================================================
-- STEP 1: Make email nullable everywhere
-- =====================================================
ALTER TABLE user_subscriptions ALTER COLUMN email DROP NOT NULL;
ALTER TABLE user_roles ALTER COLUMN email DROP NOT NULL;

-- =====================================================
-- STEP 2: user_profiles missing columns
-- =====================================================
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS onboarding_complete BOOLEAN DEFAULT false;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS photo_url TEXT;

-- =====================================================
-- STEP 3: Fix foreign keys
-- =====================================================
DO $$
BEGIN
  -- Fix user_subscriptions FK
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'user_subscriptions_user_id_fkey'
  ) THEN
    ALTER TABLE user_subscriptions DROP CONSTRAINT user_subscriptions_user_id_fkey;
  END IF;

  ALTER TABLE user_subscriptions
    ADD CONSTRAINT user_subscriptions_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
EXCEPTION WHEN others THEN
  RAISE NOTICE 'FK fix skipped: %', SQLERRM;
END $$;

-- =====================================================
-- STEP 4: RLS Policies
-- =====================================================

-- user_subscriptions
ALTER TABLE user_subscriptions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "users_read_own_subscription" ON user_subscriptions;
DROP POLICY IF EXISTS "users_insert_own_subscription" ON user_subscriptions;
DROP POLICY IF EXISTS "users_update_own_subscription" ON user_subscriptions;
CREATE POLICY "users_read_own_subscription" ON user_subscriptions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "users_insert_own_subscription" ON user_subscriptions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "users_update_own_subscription" ON user_subscriptions FOR UPDATE USING (auth.uid() = user_id);

-- user_roles
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "users_read_own_role" ON user_roles;
DROP POLICY IF EXISTS "users_insert_own_role" ON user_roles;
CREATE POLICY "users_read_own_role" ON user_roles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "users_insert_own_role" ON user_roles FOR INSERT WITH CHECK (auth.uid() = user_id);

-- user_profiles
DROP POLICY IF EXISTS "profiles_select" ON user_profiles;
DROP POLICY IF EXISTS "profiles_insert" ON user_profiles;
DROP POLICY IF EXISTS "profiles_update" ON user_profiles;
CREATE POLICY "profiles_select" ON user_profiles FOR SELECT USING (true);
CREATE POLICY "profiles_insert" ON user_profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "profiles_update" ON user_profiles FOR UPDATE USING (auth.uid() = user_id);

-- =====================================================
-- STEP 5: Update trigger function
-- =====================================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Create user profile
  INSERT INTO user_profiles (user_id, email, full_name, onboarding_complete)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)), false)
  ON CONFLICT (user_id) DO UPDATE SET email = EXCLUDED.email, updated_at = NOW();

  -- Create default subscription
  INSERT INTO user_subscriptions (user_id, email, plan, status)
  VALUES (NEW.id, NEW.email, 'free', 'active')
  ON CONFLICT (user_id) DO NOTHING;

  -- Create default role
  INSERT INTO user_roles (user_id, email, role)
  VALUES (NEW.id, NEW.email, 'user')
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- =====================================================
-- STEP 6: Fix existing users
-- =====================================================
INSERT INTO user_profiles (user_id, email, full_name, onboarding_complete)
SELECT id, email, COALESCE(raw_user_meta_data->>'full_name', split_part(email, '@', 1)), true
FROM auth.users
ON CONFLICT (user_id) DO UPDATE SET email = EXCLUDED.email, updated_at = NOW();

INSERT INTO user_subscriptions (user_id, email, plan, status)
SELECT id, email, 'free', 'active'
FROM auth.users
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO user_roles (user_id, email, role)
SELECT id, email, 'user'
FROM auth.users
ON CONFLICT (user_id) DO NOTHING;

-- =====================================================
-- DONE!
-- =====================================================
