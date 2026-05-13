-- =============================================
-- Learning & Interview Prep Tables
-- =============================================

-- Interview Prep Sessions
CREATE TABLE IF NOT EXISTS interview_prep (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  job_id UUID, -- Reference to saved job (optional)

  -- Session info
  session_type TEXT NOT NULL DEFAULT 'quick', -- 'quick', 'job_specific', 'mock'
  target_role TEXT,
  company_name TEXT,
  job_title TEXT,

  -- Questions & Answers
  questions JSONB DEFAULT '[]', -- [{id, question, category, difficulty}]
  answers JSONB DEFAULT '[]',   -- [{question_id, answer, ai_feedback, score}]

  -- Scores
  overall_score INTEGER DEFAULT 0,
  confidence_level TEXT DEFAULT 'beginner', -- 'beginner', 'intermediate', 'confident', 'expert'
  strengths JSONB DEFAULT '[]',
  improvements JSONB DEFAULT '[]',

  -- Session timing
  status TEXT DEFAULT 'in_progress', -- 'in_progress', 'completed', 'abandoned'
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  duration_minutes INTEGER DEFAULT 0,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Learning Paths
CREATE TABLE IF NOT EXISTS learning_paths (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Path info
  title TEXT NOT NULL,
  target_role TEXT,
  description TEXT,
  difficulty TEXT DEFAULT 'intermediate', -- 'beginner', 'intermediate', 'advanced'

  -- Skills breakdown
  skills JSONB DEFAULT '[]', -- [{name, priority, status, estimated_hours, resources}]

  -- Progress tracking
  total_skills INTEGER DEFAULT 0,
  completed_skills INTEGER DEFAULT 0,
  progress_percent INTEGER DEFAULT 0,

  -- Timeline
  estimated_weeks INTEGER,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,

  -- Status
  status TEXT DEFAULT 'active', -- 'active', 'paused', 'completed', 'abandoned'

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Learning Progress (individual skill tracking)
CREATE TABLE IF NOT EXISTS learning_progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  path_id UUID REFERENCES learning_paths(id) ON DELETE CASCADE,

  -- Skill info
  skill_name TEXT NOT NULL,
  category TEXT, -- 'programming', 'framework', 'tool', 'soft_skill'
  priority TEXT DEFAULT 'medium', -- 'critical', 'high', 'medium', 'low'

  -- Status
  status TEXT DEFAULT 'not_started', -- 'not_started', 'in_progress', 'completed'

  -- Resources & Notes
  resources JSONB DEFAULT '[]', -- [{title, url, type, platform, completed}]
  notes TEXT,

  -- Time tracking
  estimated_hours INTEGER,
  hours_spent DECIMAL DEFAULT 0,

  -- Timestamps
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Unique constraint for upsert
  UNIQUE(user_id, path_id, skill_name)
);

-- Interview Questions Bank (pre-populated)
CREATE TABLE IF NOT EXISTS interview_questions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Question info
  question TEXT NOT NULL,
  category TEXT NOT NULL, -- 'behavioral', 'technical', 'situational', 'role_specific'
  subcategory TEXT, -- 'leadership', 'teamwork', 'problem_solving', etc.

  -- Targeting
  roles JSONB DEFAULT '[]', -- Applicable roles
  difficulty TEXT DEFAULT 'medium', -- 'easy', 'medium', 'hard'
  experience_level TEXT, -- 'entry', 'mid', 'senior', 'lead'

  -- Answer guidance
  tips TEXT,
  sample_answer TEXT,
  key_points JSONB DEFAULT '[]',

  -- Metadata
  is_common BOOLEAN DEFAULT false,
  times_asked INTEGER DEFAULT 0,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User Achievements/Badges
CREATE TABLE IF NOT EXISTS user_achievements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,

  achievement_type TEXT NOT NULL, -- 'interview_streak', 'skills_master', 'path_complete'
  achievement_name TEXT NOT NULL,
  description TEXT,
  icon TEXT,

  -- Progress
  current_value INTEGER DEFAULT 0,
  target_value INTEGER DEFAULT 1,
  unlocked BOOLEAN DEFAULT false,
  unlocked_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- RLS Policies
-- =============================================

-- Enable RLS
ALTER TABLE interview_prep ENABLE ROW LEVEL SECURITY;
ALTER TABLE learning_paths ENABLE ROW LEVEL SECURITY;
ALTER TABLE learning_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;

-- Interview Prep Policies
CREATE POLICY "Users can manage own interview prep" ON interview_prep
FOR ALL USING (auth.uid() = user_id);

-- Learning Paths Policies
CREATE POLICY "Users can manage own learning paths" ON learning_paths
FOR ALL USING (auth.uid() = user_id);

-- Learning Progress Policies
CREATE POLICY "Users can manage own learning progress" ON learning_progress
FOR ALL USING (auth.uid() = user_id);

-- User Achievements Policies
CREATE POLICY "Users can view own achievements" ON user_achievements
FOR ALL USING (auth.uid() = user_id);

-- Interview Questions - Public read
ALTER TABLE interview_questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read interview questions" ON interview_questions
FOR SELECT USING (true);

-- =============================================
-- Insert Common Interview Questions
-- =============================================

INSERT INTO interview_questions (question, category, subcategory, difficulty, is_common, tips, key_points) VALUES
-- Behavioral Questions
('Tell me about yourself.', 'behavioral', 'introduction', 'easy', true,
 'Keep it professional and relevant. Focus on your career journey and what brings you here.',
 '["Current role", "Key achievements", "Why this opportunity"]'),

('What is your greatest strength?', 'behavioral', 'self_assessment', 'easy', true,
 'Choose a strength relevant to the role and back it with examples.',
 '["Specific strength", "Real example", "Impact/Result"]'),

('What is your greatest weakness?', 'behavioral', 'self_assessment', 'medium', true,
 'Be honest but show self-awareness and improvement efforts.',
 '["Genuine weakness", "Steps to improve", "Progress made"]'),

('Why do you want to work here?', 'behavioral', 'motivation', 'easy', true,
 'Research the company and align your goals with their mission.',
 '["Company knowledge", "Role alignment", "Career goals"]'),

('Where do you see yourself in 5 years?', 'behavioral', 'career_goals', 'medium', true,
 'Show ambition while being realistic. Align with company growth.',
 '["Career progression", "Skill development", "Company contribution"]'),

('Tell me about a challenge you overcame.', 'behavioral', 'problem_solving', 'medium', true,
 'Use STAR method: Situation, Task, Action, Result.',
 '["Clear situation", "Your actions", "Positive outcome"]'),

('Describe a time you worked in a team.', 'behavioral', 'teamwork', 'medium', true,
 'Highlight collaboration, communication, and your specific contribution.',
 '["Team context", "Your role", "Team success"]'),

('How do you handle stress and pressure?', 'behavioral', 'stress_management', 'medium', true,
 'Give specific strategies and examples of handling pressure.',
 '["Coping strategies", "Real example", "Positive outcome"]'),

('Why are you leaving your current job?', 'behavioral', 'motivation', 'medium', true,
 'Stay positive. Focus on growth opportunities, not complaints.',
 '["Growth focus", "New opportunities", "Positive framing"]'),

('What motivates you?', 'behavioral', 'motivation', 'easy', true,
 'Be genuine and align your motivations with the role.',
 '["Intrinsic motivation", "Role alignment", "Examples"]'),

-- Technical Questions (General)
('Explain a complex technical concept to a non-technical person.', 'technical', 'communication', 'medium', true,
 'Choose a concept you know well. Use analogies and simple language.',
 '["Clear explanation", "Good analogy", "Check understanding"]'),

('How do you stay updated with technology trends?', 'technical', 'learning', 'easy', true,
 'Mention specific resources, communities, and learning habits.',
 '["Learning resources", "Communities", "Recent learnings"]'),

('Describe your debugging process.', 'technical', 'problem_solving', 'medium', true,
 'Show systematic approach: reproduce, isolate, fix, test.',
 '["Systematic approach", "Tools used", "Example"]'),

('How do you prioritize tasks in a project?', 'technical', 'project_management', 'medium', true,
 'Mention frameworks like MoSCoW, impact/effort matrix.',
 '["Prioritization method", "Stakeholder input", "Flexibility"]'),

-- Situational Questions
('What would you do if you disagreed with your manager?', 'situational', 'conflict', 'hard', true,
 'Show respect while expressing your viewpoint constructively.',
 '["Respectful approach", "Data-driven", "Compromise"]'),

('How would you handle a tight deadline?', 'situational', 'time_management', 'medium', true,
 'Prioritize, communicate, and deliver what matters most.',
 '["Prioritization", "Communication", "Quality focus"]'),

('What if a team member is not contributing?', 'situational', 'teamwork', 'hard', true,
 'Address privately, understand reasons, offer support.',
 '["Private conversation", "Understanding", "Support/Escalation"]');
