-- CoinEdu Financial Dictionary, Personal Notes, Multi-Format Assessments,
-- Mastery Engine, Achievements, Specialist Programme, Contact & Settings
-- Safe, idempotent migration (never drops or alters existing user/course tables destructively)

ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_picture_url TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(40) NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS college VARCHAR(200) NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS course_of_study VARCHAR(120) NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS year_of_study VARCHAR(60) NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_specialist BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS specialist_approved_at TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN IF NOT EXISTS specialist_bio TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMPTZ;

ALTER TABLE administrator_permissions ADD COLUMN IF NOT EXISTS can_manage_dictionary BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE administrator_permissions ADD COLUMN IF NOT EXISTS can_manage_specialists BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE administrator_permissions ADD COLUMN IF NOT EXISTS can_manage_achievements BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE administrator_permissions ADD COLUMN IF NOT EXISTS can_manage_settings BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS subjects (
  id VARCHAR(64) PRIMARY KEY,
  slug VARCHAR(120) UNIQUE NOT NULL,
  name VARCHAR(160) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS term_categories (
  id VARCHAR(64) PRIMARY KEY,
  slug VARCHAR(120) UNIQUE NOT NULL,
  name VARCHAR(160) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS financial_terms (
  id VARCHAR(64) PRIMARY KEY,
  slug VARCHAR(180) UNIQUE NOT NULL,
  term VARCHAR(200) UNIQUE NOT NULL,
  aliases_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  official_definition TEXT NOT NULL,
  detailed_explanation TEXT NOT NULL,
  video_url TEXT NOT NULL DEFAULT '',
  practical_examples_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  category_id VARCHAR(64) REFERENCES term_categories(id) ON DELETE SET NULL,
  subject_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  related_term_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  status VARCHAR(24) NOT NULL DEFAULT 'PUBLISHED',
  view_count INT NOT NULL DEFAULT 0,
  search_count INT NOT NULL DEFAULT 0,
  save_count INT NOT NULL DEFAULT 0,
  video_view_count INT NOT NULL DEFAULT 0,
  created_by_user_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
  created_by_name VARCHAR(160) NOT NULL DEFAULT 'CoinEdu Editorial',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_financial_terms_status ON financial_terms(status);
CREATE INDEX IF NOT EXISTS idx_financial_terms_category ON financial_terms(category_id);

CREATE TABLE IF NOT EXISTS saved_terms (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  term_id VARCHAR(64) NOT NULL REFERENCES financial_terms(id) ON DELETE CASCADE,
  personal_meaning TEXT NOT NULL DEFAULT '',
  folder_tag VARCHAR(80) NOT NULL DEFAULT 'General',
  saved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, term_id)
);

CREATE TABLE IF NOT EXISTS term_search_history (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) REFERENCES users(id) ON DELETE CASCADE,
  term_id VARCHAR(64) NOT NULL REFERENCES financial_terms(id) ON DELETE CASCADE,
  raw_query VARCHAR(240) NOT NULL,
  matched_via_alias BOOLEAN NOT NULL DEFAULT FALSE,
  searched_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_term_search_history_user_term ON term_search_history(user_id, term_id);

CREATE TABLE IF NOT EXISTS recently_viewed_terms (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  term_id VARCHAR(64) NOT NULL REFERENCES financial_terms(id) ON DELETE CASCADE,
  viewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  view_count INT NOT NULL DEFAULT 1,
  UNIQUE(user_id, term_id)
);

CREATE TABLE IF NOT EXISTS assessment_questions (
  id VARCHAR(64) PRIMARY KEY,
  format VARCHAR(32) NOT NULL,
  prompt TEXT NOT NULL,
  scenario_text TEXT NOT NULL DEFAULT '',
  options_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  allow_multiple BOOLEAN NOT NULL DEFAULT FALSE,
  accepted_answers_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  reference_answer TEXT NOT NULL DEFAULT '',
  key_concepts_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  case_sub_questions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  explanation TEXT NOT NULL DEFAULT '',
  difficulty VARCHAR(16) NOT NULL DEFAULT 'MEDIUM',
  subject_id VARCHAR(64),
  category_id VARCHAR(64),
  term_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  status VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS test_attempts (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  format VARCHAR(32) NOT NULL,
  subject_id VARCHAR(64),
  category_id VARCHAR(64),
  difficulty VARCHAR(16) NOT NULL DEFAULT 'ALL',
  term_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_questions INT NOT NULL DEFAULT 0,
  correct_count INT NOT NULL DEFAULT 0,
  score_percentage NUMERIC(5,2) NOT NULL DEFAULT 0,
  responses_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS term_mastery_records (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  term_id VARCHAR(64) NOT NULL REFERENCES financial_terms(id) ON DELETE CASCADE,
  search_count INT NOT NULL DEFAULT 0,
  test_questions_attempted INT NOT NULL DEFAULT 0,
  test_accuracy_percentage NUMERIC(5,2) NOT NULL DEFAULT 0,
  is_mastered BOOLEAN NOT NULL DEFAULT FALSE,
  mastered_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, term_id)
);

CREATE TABLE IF NOT EXISTS achievements (
  id VARCHAR(64) PRIMARY KEY,
  code VARCHAR(80) UNIQUE NOT NULL,
  title VARCHAR(160) NOT NULL,
  description TEXT NOT NULL,
  badge_icon VARCHAR(40) NOT NULL DEFAULT 'award',
  metric_key VARCHAR(64) NOT NULL,
  threshold INT NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS student_achievements (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  achievement_id VARCHAR(64) NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
  earned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, achievement_id)
);

CREATE TABLE IF NOT EXISTS specialist_applications (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
  full_name VARCHAR(160) NOT NULL,
  email VARCHAR(200) NOT NULL,
  college VARCHAR(200) NOT NULL DEFAULT '',
  course_of_study VARCHAR(120) NOT NULL DEFAULT '',
  qualifications TEXT NOT NULL DEFAULT '',
  sample_term_topic VARCHAR(180) NOT NULL DEFAULT '',
  motivation TEXT NOT NULL DEFAULT '',
  status VARCHAR(24) NOT NULL DEFAULT 'PENDING',
  review_note TEXT NOT NULL DEFAULT '',
  reviewed_by_user_id VARCHAR(64),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS specialist_contributions (
  id VARCHAR(64) PRIMARY KEY,
  specialist_user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  specialist_name VARCHAR(160) NOT NULL,
  term_name VARCHAR(200) NOT NULL,
  aliases_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  official_definition TEXT NOT NULL,
  detailed_explanation TEXT NOT NULL,
  practical_examples_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  video_url TEXT NOT NULL DEFAULT '',
  category_id VARCHAR(64),
  subject_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  status VARCHAR(24) NOT NULL DEFAULT 'PENDING',
  published_term_id VARCHAR(64),
  review_note TEXT NOT NULL DEFAULT '',
  reviewed_by_user_id VARCHAR(64),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS contact_submissions (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  email VARCHAR(200) NOT NULL,
  subject VARCHAR(240) NOT NULL,
  message TEXT NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'NEW',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS platform_settings (
  id VARCHAR(32) PRIMARY KEY,
  settings_json JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
