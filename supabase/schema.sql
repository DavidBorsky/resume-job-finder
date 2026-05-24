create extension if not exists "pgcrypto";

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  default_location text not null default 'Philadelphia / South Jersey',
  preferred_job_categories jsonb not null default '[]'::jsonb,
  remote_preferences jsonb not null default '["hybrid","onsite","remote"]'::jsonb,
  minimum_pay numeric,
  created_at timestamptz not null default now()
);

create table if not exists resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  file_name text not null,
  file_url text,
  extracted_text text not null,
  parsed_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists jobs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  company text not null,
  location text not null,
  source text not null,
  source_url text not null unique,
  description text not null,
  salary_min numeric,
  salary_max numeric,
  salary_text text,
  salary_estimated text,
  job_type text,
  remote_type text,
  date_posted date,
  created_at timestamptz not null default now()
);

create table if not exists job_matches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  resume_id uuid references resumes(id) on delete cascade,
  job_id uuid references jobs(id) on delete cascade,
  match_score integer not null,
  match_reason text not null,
  matched_skills jsonb not null default '[]'::jsonb,
  missing_skills jsonb not null default '[]'::jsonb,
  should_apply boolean not null default false,
  suggested_keywords jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists application_tracker (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  job_id uuid references jobs(id) on delete cascade,
  status text not null default 'Found',
  notes text,
  date_applied timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists search_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  resume_id uuid references resumes(id) on delete set null,
  location text not null,
  radius integer not null default 25,
  filters jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists jobs_title_company_idx on jobs (title, company);
create index if not exists jobs_location_idx on jobs (location);
create index if not exists job_matches_user_resume_idx on job_matches (user_id, resume_id);
create index if not exists tracker_user_status_idx on application_tracker (user_id, status);
create index if not exists search_history_user_idx on search_history (user_id, created_at desc);
