-- Courses, cohorts, and enrollments schema

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Courses: the generic offerings (e.g., "Full-Stack Web Development")
CREATE TABLE IF NOT EXISTS courses (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title          VARCHAR(255) NOT NULL,
  slug           VARCHAR(255) UNIQUE NOT NULL,
  description    TEXT NOT NULL,
  syllabus       TEXT,
  instructor     VARCHAR(255),
  duration_weeks INTEGER NOT NULL DEFAULT 12,
  price_inr      INTEGER NOT NULL DEFAULT 0,
  level          VARCHAR(20) NOT NULL DEFAULT 'beginner'
                 CHECK (level IN ('beginner', 'intermediate', 'advanced')),
  is_published   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_courses_slug ON courses(slug);
CREATE INDEX IF NOT EXISTS idx_courses_published ON courses(is_published);

-- Cohorts: specific scheduled batches of a course
CREATE TABLE IF NOT EXISTS cohorts (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id      UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  name           VARCHAR(100) NOT NULL,
  start_date     DATE NOT NULL,
  end_date       DATE NOT NULL,
  capacity       INTEGER NOT NULL DEFAULT 30,
  status         VARCHAR(20) NOT NULL DEFAULT 'upcoming'
                 CHECK (status IN ('upcoming', 'in_progress', 'completed', 'cancelled')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cohorts_course ON cohorts(course_id);
CREATE INDEX IF NOT EXISTS idx_cohorts_status ON cohorts(status);

-- Enrollments: join table linking users (from auth-service) to cohorts
-- Note: user_id references users in the auth-service DB. We intentionally do
-- NOT create a FK to that table because they're in different databases.
-- This is a standard microservices pattern (no cross-DB FKs).
CREATE TABLE IF NOT EXISTS enrollments (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL,
  cohort_id      UUID NOT NULL REFERENCES cohorts(id) ON DELETE CASCADE,
  status         VARCHAR(20) NOT NULL DEFAULT 'interested'
                 CHECK (status IN ('interested', 'confirmed', 'withdrawn')),
  enrolled_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, cohort_id)
);

CREATE INDEX IF NOT EXISTS idx_enrollments_user ON enrollments(user_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_cohort ON enrollments(cohort_id);

-- updated_at trigger (shared)
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_courses_updated_at ON courses;
CREATE TRIGGER trg_courses_updated_at
BEFORE UPDATE ON courses
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_cohorts_updated_at ON cohorts;
CREATE TRIGGER trg_cohorts_updated_at
BEFORE UPDATE ON cohorts
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_enrollments_updated_at ON enrollments;
CREATE TRIGGER trg_enrollments_updated_at
BEFORE UPDATE ON enrollments
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
