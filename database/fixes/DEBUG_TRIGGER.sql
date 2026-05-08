-- =====================================================
-- DEBUG: Check what's wrong with the trigger
-- Run this FIRST to see the issue
-- =====================================================

-- 1. Check if trigger exists
SELECT 'Checking trigger...' AS step;
SELECT tgname, tgrelid::regclass, tgenabled
FROM pg_trigger
WHERE tgname = 'on_auth_user_created';

-- 2. Check if function exists and is SECURITY DEFINER
SELECT 'Checking function...' AS step;
SELECT proname, prosecdef AS is_security_definer, proowner::regrole AS owner
FROM pg_proc
WHERE proname = 'handle_new_user';

-- 3. Check tables exist with correct columns
SELECT 'Checking user_profiles columns...' AS step;
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'user_profiles'
ORDER BY ordinal_position;

SELECT 'Checking user_roles columns...' AS step;
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'user_roles'
ORDER BY ordinal_position;

SELECT 'Checking user_subscriptions columns...' AS step;
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'user_subscriptions'
ORDER BY ordinal_position;

-- 4. Check for any NOT NULL constraints that might cause issues
SELECT 'Checking NOT NULL constraints...' AS step;
SELECT table_name, column_name
FROM information_schema.columns
WHERE table_name IN ('user_profiles', 'user_roles', 'user_subscriptions')
AND is_nullable = 'NO'
AND column_name NOT IN ('id', 'user_id')
ORDER BY table_name, column_name;

-- 5. Check for any existing policies that might block
SELECT 'Checking RLS status...' AS step;
SELECT tablename,
  CASE WHEN rowsecurity THEN 'RLS ON' ELSE 'RLS OFF' END AS rls
FROM pg_tables
WHERE tablename IN ('user_profiles', 'user_roles', 'user_subscriptions');
