-- Core tables for SkillBridge

CREATE TABLE users (
  id                 SERIAL PRIMARY KEY,
  name               TEXT        NOT NULL,
  email              TEXT        NOT NULL UNIQUE,
  password_hash      TEXT        NOT NULL,
  role               TEXT        NOT NULL CHECK (role IN ('client', 'freelancer')),
  headline           TEXT        NOT NULL DEFAULT '',
  bio                TEXT        NOT NULL DEFAULT '',
  location           TEXT        NOT NULL DEFAULT '',
  skills             TEXT[]      NOT NULL DEFAULT '{}',
  hourly_rate        INTEGER,                       -- INR per hour (freelancers)
  years_experience   INTEGER     NOT NULL DEFAULT 0,
  availability_hours INTEGER     NOT NULL DEFAULT 0, -- hours per week
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE jobs (
  id               SERIAL PRIMARY KEY,
  client_id        INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title            TEXT        NOT NULL,
  description      TEXT        NOT NULL,
  category         TEXT        NOT NULL,
  skills           TEXT[]      NOT NULL DEFAULT '{}',
  budget_min       INTEGER     NOT NULL,             -- INR per hour
  budget_max       INTEGER     NOT NULL,
  experience_level TEXT        NOT NULL CHECK (experience_level IN ('entry', 'mid', 'senior')),
  hours_per_week   INTEGER     NOT NULL DEFAULT 20,
  status           TEXT        NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'completed')),
  hired_freelancer_id INTEGER  REFERENCES users(id) ON DELETE SET NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (budget_max >= budget_min)
);
CREATE INDEX jobs_status_idx ON jobs (status, created_at DESC);

CREATE TABLE proposals (
  id            SERIAL PRIMARY KEY,
  job_id        INTEGER     NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  freelancer_id INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cover_letter  TEXT        NOT NULL,
  bid_rate      INTEGER     NOT NULL,
  status        TEXT        NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (job_id, freelancer_id)
);

-- A badge is earned by passing a timed skill assessment
CREATE TABLE skill_badges (
  id        SERIAL PRIMARY KEY,
  user_id   INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  skill     TEXT        NOT NULL,
  score     INTEGER     NOT NULL CHECK (score BETWEEN 0 AND 100),
  level     TEXT        NOT NULL,
  earned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, skill)
);

-- Server-side record of each quiz attempt, so the timer and answers can't be faked in the browser
CREATE TABLE assessment_attempts (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  skill        TEXT        NOT NULL,
  question_ids TEXT[]      NOT NULL,
  started_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  submitted_at TIMESTAMPTZ,
  score        INTEGER
);
CREATE INDEX attempts_user_skill_idx ON assessment_attempts (user_id, skill, started_at DESC);

CREATE TABLE reviews (
  id          SERIAL PRIMARY KEY,
  job_id      INTEGER     NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  reviewer_id INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reviewee_id INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating      INTEGER     NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment     TEXT        NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (job_id, reviewer_id)
);

CREATE TABLE messages (
  id           SERIAL PRIMARY KEY,
  sender_id    INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipient_id INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body         TEXT        NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  read_at      TIMESTAMPTZ
);
CREATE INDEX messages_pair_idx ON messages (LEAST(sender_id, recipient_id), GREATEST(sender_id, recipient_id), created_at);
