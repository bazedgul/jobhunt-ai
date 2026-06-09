-- User resumes table for storing multiple resume versions
CREATE TABLE IF NOT EXISTS user_resumes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT DEFAULT 'Untitled Resume',
  template TEXT DEFAULT 'modern',
  color_theme TEXT DEFAULT 'blue',
  font_family TEXT DEFAULT 'inter',
  layout TEXT DEFAULT 'two-column',
  content JSONB NOT NULL DEFAULT '{}',
  is_default BOOLEAN DEFAULT FALSE,
  target_job_id UUID REFERENCES jobs(id) ON DELETE SET NULL,
  ats_score INTEGER,
  version INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Resume versions for tracking history
CREATE TABLE IF NOT EXISTS resume_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resume_id UUID REFERENCES user_resumes(id) ON DELETE CASCADE NOT NULL,
  version_number INTEGER NOT NULL,
  content JSONB NOT NULL,
  change_summary TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for faster user resume lookups
CREATE INDEX IF NOT EXISTS idx_user_resumes_user_id ON user_resumes(user_id);
CREATE INDEX IF NOT EXISTS idx_user_resumes_updated ON user_resumes(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_resume_versions_resume_id ON resume_versions(resume_id);

-- Ensure only one default resume per user
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_resumes_default ON user_resumes(user_id) WHERE is_default = TRUE;

-- Row Level Security policies
ALTER TABLE user_resumes ENABLE ROW LEVEL SECURITY;
ALTER TABLE resume_versions ENABLE ROW LEVEL SECURITY;

-- Users can only see their own resumes
CREATE POLICY "Users can view their own resumes"
  ON user_resumes FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own resumes"
  ON user_resumes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own resumes"
  ON user_resumes FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own resumes"
  ON user_resumes FOR DELETE
  USING (auth.uid() = user_id);

-- Resume versions policies
CREATE POLICY "Users can view their resume versions"
  ON resume_versions FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM user_resumes
    WHERE user_resumes.id = resume_versions.resume_id
    AND user_resumes.user_id = auth.uid()
  ));

CREATE POLICY "Users can create resume versions"
  ON resume_versions FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM user_resumes
    WHERE user_resumes.id = resume_versions.resume_id
    AND user_resumes.user_id = auth.uid()
  ));

-- Function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_resume_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update timestamp
DROP TRIGGER IF EXISTS update_user_resumes_timestamp ON user_resumes;
CREATE TRIGGER update_user_resumes_timestamp
  BEFORE UPDATE ON user_resumes
  FOR EACH ROW
  EXECUTE FUNCTION update_resume_timestamp();

-- Function to auto-save resume version on significant changes
CREATE OR REPLACE FUNCTION save_resume_version()
RETURNS TRIGGER AS $$
BEGIN
  -- Only save version if content has changed
  IF OLD.content IS DISTINCT FROM NEW.content THEN
    INSERT INTO resume_versions (resume_id, version_number, content, change_summary)
    VALUES (NEW.id, NEW.version, OLD.content, 'Auto-saved version');

    -- Increment version number
    NEW.version = COALESCE(OLD.version, 0) + 1;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for auto-saving versions
DROP TRIGGER IF EXISTS auto_save_resume_version ON user_resumes;
CREATE TRIGGER auto_save_resume_version
  BEFORE UPDATE ON user_resumes
  FOR EACH ROW
  EXECUTE FUNCTION save_resume_version();

-- Function to set new resume as default if no default exists
CREATE OR REPLACE FUNCTION set_default_resume()
RETURNS TRIGGER AS $$
BEGIN
  -- If this is the first resume for the user, make it default
  IF NOT EXISTS (
    SELECT 1 FROM user_resumes
    WHERE user_id = NEW.user_id AND id != NEW.id
  ) THEN
    NEW.is_default = TRUE;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for setting default resume
DROP TRIGGER IF EXISTS set_default_resume_trigger ON user_resumes;
CREATE TRIGGER set_default_resume_trigger
  BEFORE INSERT ON user_resumes
  FOR EACH ROW
  EXECUTE FUNCTION set_default_resume();

-- Keep only last 10 versions per resume
CREATE OR REPLACE FUNCTION cleanup_old_versions()
RETURNS TRIGGER AS $$
BEGIN
  DELETE FROM resume_versions
  WHERE resume_id = NEW.resume_id
  AND id NOT IN (
    SELECT id FROM resume_versions
    WHERE resume_id = NEW.resume_id
    ORDER BY created_at DESC
    LIMIT 10
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS cleanup_resume_versions ON resume_versions;
CREATE TRIGGER cleanup_resume_versions
  AFTER INSERT ON resume_versions
  FOR EACH ROW
  EXECUTE FUNCTION cleanup_old_versions();
