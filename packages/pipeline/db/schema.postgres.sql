-- Production schema (PostgreSQL 16, AWS RDS me-central-1). Same tables as the SQLite proof of concept.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TYPE job_status AS ENUM ('live', 'held', 'rejected', 'expired', 'duplicate');
CREATE TYPE job_level  AS ENUM ('entry', 'mid', 'senior', 'leadership');

CREATE TABLE sources (
  id            text PRIMARY KEY,
  kind          text NOT NULL,
  employer      text NOT NULL,
  config        jsonb NOT NULL,
  enabled       boolean NOT NULL DEFAULT false,
  approved_by   text,                       -- who confirmed the source may be used
  approved_at   timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE jobs (
  id                  text PRIMARY KEY,         -- "<source_id>:<external_id>"
  source_id           text NOT NULL REFERENCES sources(id),
  source_kind         text NOT NULL,
  external_id         text NOT NULL,
  title               text NOT NULL,
  employer            text NOT NULL,            -- internal only
  display_employer    text NOT NULL,            -- what the site shows
  url                 text NOT NULL,
  apply_url           text NOT NULL,
  city                text,
  country             char(2),
  remote              boolean NOT NULL DEFAULT false,
  level               job_level NOT NULL,
  func                text NOT NULL,
  industry            text,
  employment_type     text NOT NULL,
  salary_monthly_min  integer,
  salary_monthly_max  integer,
  salary_currency     char(3),
  description         text NOT NULL,
  posted_at           timestamptz NOT NULL,
  expires_at          timestamptz NOT NULL,
  fingerprint         text NOT NULL,
  quality_score       smallint NOT NULL,
  quality_flags       text[] NOT NULL DEFAULT '{}',
  status              job_status NOT NULL,
  duplicate_of        text REFERENCES jobs(id),
  reviewed_by         text,                     -- set when a person approves a held job
  first_seen_at       timestamptz NOT NULL,
  last_seen_at        timestamptz NOT NULL,
  search              tsvector GENERATED ALWAYS AS (
                        setweight(to_tsvector('simple', coalesce(title, '')), 'A') ||
                        setweight(to_tsvector('simple', coalesce(display_employer, '')), 'B') ||
                        setweight(to_tsvector('simple', coalesce(description, '')), 'C')) STORED
);

CREATE INDEX jobs_fingerprint ON jobs (fingerprint);
CREATE INDEX jobs_browse      ON jobs (status, country, level, posted_at DESC);
CREATE INDEX jobs_source      ON jobs (source_id, status);
CREATE INDEX jobs_search      ON jobs USING gin (search);
CREATE INDEX jobs_title_trgm  ON jobs USING gin (title gin_trgm_ops);   -- typo-tolerant title search

CREATE TABLE runs (
  id          bigserial PRIMARY KEY,
  source_id   text NOT NULL REFERENCES sources(id),
  started_at  timestamptz NOT NULL,
  fetched     integer, inserted integer, updated integer, duplicates integer,
  held        integer, rejected integer, expired integer,
  error       text,
  ms          integer
);
CREATE INDEX runs_source ON runs (source_id, id DESC);
