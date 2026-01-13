-- WARNING: This schema is for context only and is not meant to be run.
-- Table order and constraints may not be valid for execution.

CREATE TABLE public.application_analysis (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  application_id uuid NOT NULL,
  valid_resume text,
  candidate_name text,
  candidate_email text,
  candidate_location text,
  candidate_phone text,
  years_experience text,
  role text,
  key_achievements jsonb,
  technical_skills jsonb,
  overall_score numeric,
  score_breakdown jsonb,
  fit_reasoning jsonb,
  raw_response jsonb,
  created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT application_analysis_pkey PRIMARY KEY (id),
  CONSTRAINT application_analysis_application_id_fkey FOREIGN KEY (application_id) REFERENCES public.applications(id)
);
CREATE TABLE public.application_status (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  application_id uuid NOT NULL,
  status character varying DEFAULT 'new'::character varying,
  reviewed_by uuid,
  notes text,
  updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT application_status_pkey PRIMARY KEY (id),
  CONSTRAINT application_status_application_id_fkey FOREIGN KEY (application_id) REFERENCES public.applications(id),
  CONSTRAINT application_status_reviewed_by_fkey FOREIGN KEY (reviewed_by) REFERENCES public.users(id)
);
CREATE TABLE public.application_status_history (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  application_id uuid NOT NULL,
  old_status text,
  new_status text NOT NULL,
  changed_by text,
  reason text,
  changed_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT application_status_history_pkey PRIMARY KEY (id),
  CONSTRAINT application_status_history_application_id_fkey FOREIGN KEY (application_id) REFERENCES public.applications(id)
);
CREATE TABLE public.applications (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL,
  job_id uuid NOT NULL,
  applicant_name text NOT NULL,
  applicant_email text NOT NULL,
  applicant_contact text NOT NULL,
  resume_url text,
  resume_filename text,
  application_status text DEFAULT 'Applied'::text CHECK (application_status = ANY (ARRAY['Applied'::text, 'Reviewed'::text, 'Shortlisted'::text, 'Rejected'::text, 'Offer'::text])),
  internal_notes text,
  created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT applications_pkey PRIMARY KEY (id),
  CONSTRAINT applications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id),
  CONSTRAINT applications_job_id_fkey FOREIGN KEY (job_id) REFERENCES public.jobs(id)
);
CREATE TABLE public.jobs (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  title text NOT NULL,
  company text NOT NULL,
  location text,
  job_type text,
  salary text,
  description text,
  requirements jsonb DEFAULT '[]'::jsonb,
  benefits jsonb DEFAULT '[]'::jsonb,
  is_active boolean DEFAULT true,
  created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
  recruiter_id uuid,
  share_token character varying NOT NULL DEFAULT uuid_generate_v4() UNIQUE,
  status character varying DEFAULT 'open'::character varying,
  posted_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
  closed_at timestamp without time zone,
  CONSTRAINT jobs_pkey PRIMARY KEY (id),
  CONSTRAINT jobs_recruiter_id_fkey FOREIGN KEY (recruiter_id) REFERENCES public.users(id)
);
CREATE TABLE public.recruiter_users (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  email text NOT NULL UNIQUE,
  name text NOT NULL,
  role text DEFAULT 'recruiter'::text CHECK (role = ANY (ARRAY['recruiter'::text, 'hr'::text, 'admin'::text])),
  created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT recruiter_users_pkey PRIMARY KEY (id)
);
CREATE TABLE public.resumes (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL,
  application_id uuid,
  file_url text NOT NULL,
  file_name text NOT NULL,
  file_size integer,
  file_type text CHECK (file_type = ANY (ARRAY['pdf'::text, 'doc'::text, 'docx'::text])),
  is_profile_resume boolean DEFAULT false,
  created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT resumes_pkey PRIMARY KEY (id),
  CONSTRAINT resumes_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id),
  CONSTRAINT resumes_application_id_fkey FOREIGN KEY (application_id) REFERENCES public.applications(id)
);
CREATE TABLE public.users (
  id uuid NOT NULL,
  email text NOT NULL UNIQUE,
  name text NOT NULL,
  picture_url text,
  address text,
  contact text,
  latest_resume_url text,
  created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
  role character varying DEFAULT 'candidate'::character varying,
  password_hash character varying,
  auth_method character varying DEFAULT 'google'::character varying,
  email_verified boolean DEFAULT false,
  last_login timestamp with time zone,
  account_locked boolean DEFAULT false,
  failed_login_attempts integer DEFAULT 0,
  CONSTRAINT users_pkey PRIMARY KEY (id)
);