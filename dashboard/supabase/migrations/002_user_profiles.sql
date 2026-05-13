-- =============================================
-- USER PROFILES TABLE (Central Data Hub)
-- =============================================
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,

  -- Basic Info
  full_name TEXT,
  headline TEXT, -- "Senior Frontend Developer"
  photo_url TEXT,
  phone TEXT,
  location TEXT,
  linkedin_url TEXT,
  portfolio_url TEXT,

  -- Resume Data (AI Parsed)
  resume_url TEXT,
  resume_file_name TEXT,
  resume_uploaded_at TIMESTAMPTZ,

  -- Parsed from Resume (JSONB for flexibility)
  parsed_skills JSONB DEFAULT '[]', -- [{name: "React", level: "expert", years: 3}]
  parsed_experience JSONB DEFAULT '[]', -- [{company, role, duration, description}]
  parsed_education JSONB DEFAULT '[]', -- [{degree, school, year}]
  parsed_certifications JSONB DEFAULT '[]', -- [{name, issuer, year}]
  parsed_projects JSONB DEFAULT '[]', -- [{name, description, technologies}]
  parsed_summary TEXT, -- AI generated summary

  -- GitHub/GitLab Data
  github_username TEXT,
  github_access_token TEXT, -- encrypted
  github_connected_at TIMESTAMPTZ,
  github_data JSONB DEFAULT '{}', -- {repos, contributions, languages, etc.}
  github_skills JSONB DEFAULT '{}', -- {React: 85, Node: 70, ...}

  gitlab_username TEXT,
  gitlab_access_token TEXT,
  gitlab_connected_at TIMESTAMPTZ,
  gitlab_data JSONB DEFAULT '{}',

  -- Job Preferences
  target_roles TEXT[] DEFAULT '{}',
  target_locations TEXT[] DEFAULT '{}',
  work_type TEXT DEFAULT 'any', -- 'remote', 'onsite', 'hybrid', 'any'
  experience_level TEXT, -- 'entry', 'mid', 'senior', 'lead'
  salary_min INTEGER,
  salary_max INTEGER,
  salary_currency TEXT DEFAULT 'USD',
  available_from DATE,
  notice_period TEXT, -- 'immediate', '2_weeks', '1_month', etc.

  -- Career Goals
  career_goals TEXT,
  target_companies TEXT[] DEFAULT '{}',
  industries TEXT[] DEFAULT '{}',

  -- Computed Scores (Updated by AI)
  skill_score INTEGER DEFAULT 0, -- 0-100
  market_fit_score INTEGER DEFAULT 0, -- 0-100
  profile_strength INTEGER DEFAULT 0, -- 0-100
  resume_score INTEGER DEFAULT 0, -- 0-100

  -- Skills Summary (Combined from resume + GitHub)
  all_skills JSONB DEFAULT '[]', -- [{name, source, level, verified}]
  skill_gaps JSONB DEFAULT '[]', -- [{skill, importance, resources}]

  -- Status
  onboarding_complete BOOLEAN DEFAULT FALSE,
  onboarding_step INTEGER DEFAULT 0,
  profile_visibility TEXT DEFAULT 'private', -- 'private', 'public', 'recruiters'

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_resume_parse TIMESTAMPTZ,
  last_github_sync TIMESTAMPTZ,
  last_skill_analysis TIMESTAMPTZ
);

-- =============================================
-- AI RECOMMENDATIONS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS public.ai_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,

  type TEXT NOT NULL, -- 'skill', 'job', 'resume', 'learning', 'action'
  category TEXT, -- 'high_priority', 'quick_win', 'long_term'
  priority INTEGER DEFAULT 5, -- 1-10

  title TEXT NOT NULL,
  description TEXT,
  reason TEXT, -- Why this recommendation

  action_type TEXT, -- 'learn', 'apply', 'update', 'connect'
  action_url TEXT,
  action_data JSONB,

  -- Progress
  status TEXT DEFAULT 'pending', -- 'pending', 'in_progress', 'completed', 'dismissed'
  completed_at TIMESTAMPTZ,
  dismissed_at TIMESTAMPTZ,

  -- Validity
  expires_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- USER SKILLS TABLE (Detailed Tracking)
-- =============================================
CREATE TABLE IF NOT EXISTS public.user_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,

  skill_name TEXT NOT NULL,
  category TEXT, -- 'programming', 'framework', 'tool', 'soft_skill'

  -- Proficiency
  self_rating INTEGER, -- 1-10 (user's self assessment)
  ai_rating INTEGER, -- 1-10 (AI assessment from resume/GitHub)
  verified_rating INTEGER, -- 1-10 (from GitHub activity)

  -- Sources
  from_resume BOOLEAN DEFAULT FALSE,
  from_github BOOLEAN DEFAULT FALSE,
  from_user BOOLEAN DEFAULT FALSE, -- manually added

  -- GitHub metrics (if applicable)
  github_repos_count INTEGER,
  github_commits_count INTEGER,
  github_lines_of_code INTEGER,

  -- Experience
  years_of_experience NUMERIC(3,1),
  last_used_date DATE,

  -- Market data
  market_demand INTEGER, -- 1-100
  avg_salary_impact INTEGER, -- percentage

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(user_id, skill_name)
);

-- =============================================
-- LEARNING PROGRESS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS public.learning_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,

  skill_name TEXT NOT NULL,
  resource_type TEXT, -- 'course', 'tutorial', 'book', 'project'
  resource_name TEXT,
  resource_url TEXT,
  platform TEXT, -- 'Udemy', 'Coursera', 'YouTube', etc.

  status TEXT DEFAULT 'not_started', -- 'not_started', 'in_progress', 'completed'
  progress_percent INTEGER DEFAULT 0,

  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,

  notes TEXT,
  rating INTEGER, -- User's rating of the resource

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- INDEXES
-- =============================================
CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id ON public.user_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_profiles_github ON public.user_profiles(github_username);
CREATE INDEX IF NOT EXISTS idx_ai_recommendations_user_id ON public.ai_recommendations(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_recommendations_status ON public.ai_recommendations(status);
CREATE INDEX IF NOT EXISTS idx_user_skills_user_id ON public.user_skills(user_id);
CREATE INDEX IF NOT EXISTS idx_user_skills_name ON public.user_skills(skill_name);
CREATE INDEX IF NOT EXISTS idx_learning_progress_user_id ON public.learning_progress(user_id);

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_progress ENABLE ROW LEVEL SECURITY;

-- User Profiles Policies
CREATE POLICY "Users can view own profile" ON public.user_profiles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own profile" ON public.user_profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own profile" ON public.user_profiles
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own profile" ON public.user_profiles
  FOR DELETE USING (auth.uid() = user_id);

-- AI Recommendations Policies
CREATE POLICY "Users can view own recommendations" ON public.ai_recommendations
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own recommendations" ON public.ai_recommendations
  FOR ALL USING (auth.uid() = user_id);

-- User Skills Policies
CREATE POLICY "Users can view own skills" ON public.user_skills
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own skills" ON public.user_skills
  FOR ALL USING (auth.uid() = user_id);

-- Learning Progress Policies
CREATE POLICY "Users can view own learning" ON public.learning_progress
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own learning" ON public.learning_progress
  FOR ALL USING (auth.uid() = user_id);

-- Super Admin Access
CREATE POLICY "Super admins full access profiles" ON public.user_profiles
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND auth.users.raw_user_meta_data->>'is_super_admin' = 'true'
    )
  );

-- =============================================
-- FUNCTIONS
-- =============================================

-- Function to update profile timestamps
CREATE OR REPLACE FUNCTION update_profile_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for auto-updating timestamps
DROP TRIGGER IF EXISTS update_user_profiles_timestamp ON public.user_profiles;
CREATE TRIGGER update_user_profiles_timestamp
  BEFORE UPDATE ON public.user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_profile_timestamp();

-- Function to calculate profile strength
CREATE OR REPLACE FUNCTION calculate_profile_strength(p_user_id UUID)
RETURNS INTEGER AS $$
DECLARE
  strength INTEGER := 0;
  profile_row public.user_profiles%ROWTYPE;
BEGIN
  SELECT * INTO profile_row FROM public.user_profiles WHERE user_id = p_user_id;

  IF profile_row IS NULL THEN
    RETURN 0;
  END IF;

  -- Basic info (20 points)
  IF profile_row.full_name IS NOT NULL THEN strength := strength + 5; END IF;
  IF profile_row.headline IS NOT NULL THEN strength := strength + 5; END IF;
  IF profile_row.photo_url IS NOT NULL THEN strength := strength + 5; END IF;
  IF profile_row.location IS NOT NULL THEN strength := strength + 5; END IF;

  -- Resume (25 points)
  IF profile_row.resume_url IS NOT NULL THEN strength := strength + 10; END IF;
  IF jsonb_array_length(profile_row.parsed_skills) > 0 THEN strength := strength + 5; END IF;
  IF jsonb_array_length(profile_row.parsed_experience) > 0 THEN strength := strength + 5; END IF;
  IF jsonb_array_length(profile_row.parsed_education) > 0 THEN strength := strength + 5; END IF;

  -- GitHub (20 points)
  IF profile_row.github_username IS NOT NULL THEN strength := strength + 10; END IF;
  IF profile_row.github_skills IS NOT NULL AND profile_row.github_skills != '{}' THEN
    strength := strength + 10;
  END IF;

  -- Preferences (20 points)
  IF array_length(profile_row.target_roles, 1) > 0 THEN strength := strength + 5; END IF;
  IF array_length(profile_row.target_locations, 1) > 0 THEN strength := strength + 5; END IF;
  IF profile_row.salary_min IS NOT NULL THEN strength := strength + 5; END IF;
  IF profile_row.experience_level IS NOT NULL THEN strength := strength + 5; END IF;

  -- Links (15 points)
  IF profile_row.linkedin_url IS NOT NULL THEN strength := strength + 5; END IF;
  IF profile_row.portfolio_url IS NOT NULL THEN strength := strength + 5; END IF;
  IF profile_row.phone IS NOT NULL THEN strength := strength + 5; END IF;

  RETURN LEAST(strength, 100);
END;
$$ LANGUAGE plpgsql;
