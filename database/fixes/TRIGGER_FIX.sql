-- =====================================================
-- TRIGGER FIX - More robust version
-- Run this in Supabase SQL Editor
-- =====================================================

-- Step 1: Drop existing trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Step 2: Check and fix table constraints
-- Make email nullable in user_subscriptions if it's NOT NULL
DO $$
BEGIN
  -- Check if email column has NOT NULL constraint and remove it
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_subscriptions'
    AND column_name = 'email'
    AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE user_subscriptions ALTER COLUMN email DROP NOT NULL;
  END IF;
END $$;

-- Step 3: Create a simpler, more robust trigger function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Insert into user_profiles (minimal required fields)
  BEGIN
    INSERT INTO public.user_profiles (user_id, full_name, photo_url, onboarding_complete)
    VALUES (
      NEW.id,
      COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
      COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture', NULL),
      FALSE
    )
    ON CONFLICT (user_id) DO NOTHING;
  EXCEPTION WHEN OTHERS THEN
    RAISE LOG 'Error creating user_profile for %: %', NEW.id, SQLERRM;
  END;

  -- Insert into user_roles
  BEGIN
    INSERT INTO public.user_roles (user_id, email, role)
    VALUES (
      NEW.id,
      NEW.email,
      CASE WHEN NEW.email = 'bazedmmii@gmail.com' THEN 'super_admin' ELSE 'user' END
    )
    ON CONFLICT (user_id) DO NOTHING;
  EXCEPTION WHEN OTHERS THEN
    RAISE LOG 'Error creating user_role for %: %', NEW.id, SQLERRM;
  END;

  -- Insert into user_subscriptions
  BEGIN
    INSERT INTO public.user_subscriptions (user_id, plan, status)
    VALUES (NEW.id, 'free', 'active')
    ON CONFLICT (user_id) DO NOTHING;
  EXCEPTION WHEN OTHERS THEN
    RAISE LOG 'Error creating user_subscription for %: %', NEW.id, SQLERRM;
  END;

  RETURN NEW;
END;
$$;

-- Step 4: Create the trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Step 5: Verify
SELECT 'Trigger recreated successfully!' AS status;

SELECT tgname AS trigger_name, tgrelid::regclass AS on_table
FROM pg_trigger
WHERE tgname = 'on_auth_user_created';

-- Step 6: Test by checking existing function
SELECT proname, prosecdef AS security_definer
FROM pg_proc
WHERE proname = 'handle_new_user';
