-- Migration: Add automation_settings column to user_freelance_profiles
-- Run this if you already have the table created

-- Add automation_settings column if not exists
ALTER TABLE user_freelance_profiles
ADD COLUMN IF NOT EXISTS automation_settings JSONB DEFAULT '{}';

-- Verify the column was added
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'user_freelance_profiles'
AND column_name = 'automation_settings';
