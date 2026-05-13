-- =====================================================
-- FREELANCE PLATFORMS SEED DATA
-- Run this after creating the freelance_platforms table
-- =====================================================

-- Insert all supported platforms
INSERT INTO freelance_platforms (name, display_name, base_url, api_available, scraper_available, rss_available, rss_url, color, daily_limit, min_delay_minutes, is_active)
VALUES
  -- API Available Platforms
  ('upwork', 'Upwork', 'https://www.upwork.com', true, true, true, 'https://www.upwork.com/ab/feed/jobs/rss', '#14a800', 20, 5, true),
  ('freelancer', 'Freelancer.com', 'https://www.freelancer.com', true, true, false, NULL, '#0e76a8', 50, 3, true),
  ('remoteok', 'RemoteOK', 'https://remoteok.com', true, false, true, 'https://remoteok.com/remote-jobs.json', '#ff6347', 100, 1, true),

  -- RSS Available Platforms
  ('flexjobs', 'FlexJobs', 'https://www.flexjobs.com', false, true, true, NULL, '#00a650', 30, 10, true),
  ('remoteco', 'Remote.co', 'https://remote.co', false, true, true, 'https://remote.co/remote-jobs/feed/', '#4a90d9', 50, 5, true),
  ('weworkremotely', 'We Work Remotely', 'https://weworkremotely.com', false, true, true, 'https://weworkremotely.com/categories/remote-programming-jobs.rss', '#3b82f6', 50, 5, true),
  ('workingnomads', 'Working Nomads', 'https://www.workingnomads.com', false, true, true, 'https://www.workingnomads.com/jobs/feed', '#ff9800', 50, 5, true),
  ('simplyhired', 'SimplyHired', 'https://www.simplyhired.com', false, true, true, NULL, '#5c2d91', 50, 5, true),

  -- Scraper Only Platforms
  ('fiverr', 'Fiverr', 'https://www.fiverr.com', false, true, false, NULL, '#1dbf73', 10, 15, true),
  ('toptal', 'Toptal', 'https://www.toptal.com', false, true, false, NULL, '#204ecf', 20, 30, true),
  ('guru', 'Guru', 'https://www.guru.com', false, true, false, NULL, '#4285f4', 30, 5, true),
  ('peopleperhour', 'PeoplePerHour', 'https://www.peopleperhour.com', false, true, false, NULL, '#00bcd4', 15, 10, true),
  ('99designs', '99designs', 'https://99designs.com', false, true, false, NULL, '#ff5722', 20, 10, true),
  ('contra', 'Contra', 'https://contra.com', false, true, false, NULL, '#000000', 30, 5, true),
  ('arcdev', 'Arc.dev', 'https://arc.dev', false, true, false, NULL, '#7c3aed', 30, 5, true),
  ('linkedin', 'LinkedIn Jobs', 'https://www.linkedin.com/jobs', false, true, false, NULL, '#0077b5', 25, 10, true)

ON CONFLICT (name) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  base_url = EXCLUDED.base_url,
  api_available = EXCLUDED.api_available,
  scraper_available = EXCLUDED.scraper_available,
  rss_available = EXCLUDED.rss_available,
  rss_url = EXCLUDED.rss_url,
  color = EXCLUDED.color,
  daily_limit = EXCLUDED.daily_limit,
  min_delay_minutes = EXCLUDED.min_delay_minutes,
  is_active = EXCLUDED.is_active,
  updated_at = NOW();

-- Verify platforms were inserted
SELECT name, display_name,
  CASE
    WHEN api_available THEN 'API'
    WHEN rss_available THEN 'RSS'
    ELSE 'Scraper'
  END as method,
  color, daily_limit
FROM freelance_platforms
ORDER BY display_name;
