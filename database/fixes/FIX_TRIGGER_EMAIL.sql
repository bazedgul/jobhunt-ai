-- =====================================================
-- FIX: Add email to user_profiles in trigger
-- Run this in Supabase SQL Editor
-- =====================================================

-- Step 1: Add email column to user_profiles if not exists
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS email TEXT;

-- Step 2: Update trigger to include email
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Create profile with email
  INSERT INTO public.user_profiles (user_id, email, full_name, photo_url, onboarding_complete)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture', NULL),
    FALSE
  )
  ON CONFLICT (user_id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = COALESCE(EXCLUDED.full_name, user_profiles.full_name),
    updated_at = NOW();

  -- Create role with email
  INSERT INTO public.user_roles (user_id, email, role)
  VALUES (
    NEW.id,
    NEW.email,
    CASE WHEN NEW.email = 'bazedmmii@gmail.com' THEN 'super_admin' ELSE 'user' END
  )
  ON CONFLICT (user_id) DO UPDATE SET
    email = EXCLUDED.email,
    updated_at = NOW();

  -- Create subscription
  INSERT INTO public.user_subscriptions (user_id, email, plan, status)
  VALUES (NEW.id, NEW.email, 'free', 'active')
  ON CONFLICT (user_id) DO UPDATE SET
    email = EXCLUDED.email,
    updated_at = NOW();

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'handle_new_user error: %', SQLERRM;
  RETURN NEW;
END;
$$;

-- Recreate trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Step 3: Backfill email for existing users who don't have it
UPDATE user_profiles p
SET email = u.email
FROM auth.users u
WHERE p.user_id = u.id AND (p.email IS NULL OR p.email = '');

UPDATE user_roles r
SET email = u.email
FROM auth.users u
WHERE r.user_id = u.id AND (r.email IS NULL OR r.email = '');

UPDATE user_subscriptions s
SET email = u.email
FROM auth.users u
WHERE s.user_id = u.id AND (s.email IS NULL OR s.email = '');

-- Step 4: Verify
SELECT 'Emails updated!' AS status;
SELECT user_id, email, full_name FROM user_profiles ORDER BY created_at DESC LIMIT 10;
