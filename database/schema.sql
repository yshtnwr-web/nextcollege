-- ============================================================
-- CollegeAI Database Schema
-- PostgreSQL 15+
-- ============================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ============================================================
-- CORE TABLES
-- ============================================================

CREATE TABLE boards (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  short_name VARCHAR(20) NOT NULL,
  type VARCHAR(20) CHECK (type IN ('central','state','international')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE streams (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  short_name VARCHAR(20),
  description TEXT
);

CREATE TABLE courses (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  short_name VARCHAR(50) NOT NULL,
  degree_type VARCHAR(50),
  duration_years INTEGER DEFAULT 4,
  stream_id INTEGER REFERENCES streams(id),
  min_eligibility_pct DECIMAL(5,2) DEFAULT 50.0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE states (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  code VARCHAR(5) NOT NULL UNIQUE
);

CREATE TABLE cities (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  state_id INTEGER REFERENCES states(id),
  tier INTEGER CHECK (tier IN (1,2,3))
);

-- ============================================================
-- COLLEGES
-- ============================================================

CREATE TABLE colleges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(300) NOT NULL,
  short_name VARCHAR(100),
  college_type VARCHAR(20) CHECK (college_type IN ('government','private','deemed','autonomous')),
  city_id INTEGER REFERENCES cities(id),
  established_year INTEGER,
  nirf_rank INTEGER,
  naac_grade VARCHAR(5),
  nba_accredited BOOLEAN DEFAULT FALSE,
  website VARCHAR(500),
  phone VARCHAR(20),
  email VARCHAR(200),
  address TEXT,
  logo_url VARCHAR(500),
  hostel_available BOOLEAN DEFAULT FALSE,
  hostel_capacity INTEGER,
  total_seats INTEGER,
  campus_area_acres DECIMAL(8,2),
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_colleges_type ON colleges(college_type);
CREATE INDEX idx_colleges_city ON colleges(city_id);
CREATE INDEX idx_colleges_nirf ON colleges(nirf_rank);
CREATE INDEX idx_colleges_name_trgm ON colleges USING gin(name gin_trgm_ops);

-- ============================================================
-- COURSES OFFERED BY COLLEGES
-- ============================================================

CREATE TABLE college_courses (
  id SERIAL PRIMARY KEY,
  college_id UUID REFERENCES colleges(id) ON DELETE CASCADE,
  course_id INTEGER REFERENCES courses(id),
  specialization VARCHAR(200),
  total_seats INTEGER,
  annual_fees_min INTEGER,
  annual_fees_max INTEGER,
  annual_fees_hostel INTEGER,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(college_id, course_id, specialization)
);

-- ============================================================
-- CUTOFF DATA (Historical)
-- ============================================================

CREATE TABLE entrance_exams (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  short_name VARCHAR(30) NOT NULL,
  exam_type VARCHAR(50),
  score_type VARCHAR(20) CHECK (score_type IN ('rank','score','percentile')),
  max_score INTEGER,
  conducting_body VARCHAR(200)
);

CREATE TABLE cutoffs (
  id SERIAL PRIMARY KEY,
  college_course_id INTEGER REFERENCES college_courses(id),
  year INTEGER NOT NULL,
  category VARCHAR(20) CHECK (category IN ('general','obc','sc','st','ews','pwd')),
  round_number INTEGER DEFAULT 1,
  exam_id INTEGER REFERENCES entrance_exams(id),
  cutoff_score DECIMAL(10,2),
  cutoff_rank INTEGER,
  cutoff_percentile DECIMAL(6,3),
  board_pct_min DECIMAL(5,2),
  seats_allotted INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_cutoffs_year ON cutoffs(year);
CREATE INDEX idx_cutoffs_college_course ON cutoffs(college_course_id);
CREATE INDEX idx_cutoffs_category ON cutoffs(category);

-- ============================================================
-- PLACEMENT DATA
-- ============================================================

CREATE TABLE placements (
  id SERIAL PRIMARY KEY,
  college_id UUID REFERENCES colleges(id),
  course_id INTEGER REFERENCES courses(id),
  year INTEGER NOT NULL,
  avg_package_lpa DECIMAL(6,2),
  median_package_lpa DECIMAL(6,2),
  highest_package_lpa DECIMAL(6,2),
  placement_pct DECIMAL(5,2),
  companies_visited INTEGER,
  top_recruiter_1 VARCHAR(200),
  top_recruiter_2 VARCHAR(200),
  top_recruiter_3 VARCHAR(200),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- SCHOLARSHIPS
-- ============================================================

CREATE TABLE scholarships (
  id SERIAL PRIMARY KEY,
  name VARCHAR(300) NOT NULL,
  provider VARCHAR(200),
  amount_per_year INTEGER,
  renewable BOOLEAN DEFAULT TRUE,
  min_marks_pct DECIMAL(5,2),
  max_marks_pct DECIMAL(5,2),
  eligible_categories TEXT[],
  eligible_streams TEXT[],
  eligible_courses TEXT[],
  income_limit INTEGER,
  gender_restriction VARCHAR(10) CHECK (gender_restriction IN ('all','male','female')),
  description TEXT,
  application_url VARCHAR(500),
  deadline_month INTEGER,
  is_active BOOLEAN DEFAULT TRUE
);

-- ============================================================
-- USERS
-- ============================================================

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(300) UNIQUE NOT NULL,
  phone VARCHAR(15),
  name VARCHAR(200),
  password_hash VARCHAR(300),
  auth_provider VARCHAR(30) DEFAULT 'email',
  auth_provider_id VARCHAR(300),
  is_verified BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_login TIMESTAMPTZ
);

CREATE INDEX idx_users_email ON users(email);

-- ============================================================
-- STUDENT PROFILES
-- ============================================================

CREATE TABLE student_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  board_id INTEGER REFERENCES boards(id),
  stream_id INTEGER REFERENCES streams(id),
  marks_percentage DECIMAL(5,2),
  marks_cgpa DECIMAL(4,2),
  pass_year INTEGER DEFAULT EXTRACT(YEAR FROM NOW()),
  category VARCHAR(20) DEFAULT 'general',
  gender VARCHAR(10),
  state_id INTEGER REFERENCES states(id),
  city_preference_id INTEGER REFERENCES cities(id),
  annual_budget_min INTEGER DEFAULT 0,
  annual_budget_max INTEGER DEFAULT 2000000,
  hostel_required BOOLEAN DEFAULT FALSE,
  govt_preferred BOOLEAN DEFAULT FALSE,
  private_ok BOOLEAN DEFAULT TRUE,
  preferred_courses INTEGER[],
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- ENTRANCE EXAM SCORES (per student)
-- ============================================================

CREATE TABLE student_exam_scores (
  id SERIAL PRIMARY KEY,
  profile_id UUID REFERENCES student_profiles(id) ON DELETE CASCADE,
  exam_id INTEGER REFERENCES entrance_exams(id),
  score DECIMAL(10,2),
  rank INTEGER,
  percentile DECIMAL(6,3),
  year INTEGER
);

-- ============================================================
-- WISHLISTS / SAVED COLLEGES
-- ============================================================

CREATE TABLE wishlists (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  college_course_id INTEGER REFERENCES college_courses(id),
  added_at TIMESTAMPTZ DEFAULT NOW(),
  notes TEXT,
  UNIQUE(user_id, college_course_id)
);

-- ============================================================
-- RECOMMENDATIONS (AI generated, cached)
-- ============================================================

CREATE TABLE recommendations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID REFERENCES student_profiles(id),
  college_course_id INTEGER REFERENCES college_courses(id),
  category VARCHAR(10) CHECK (category IN ('dream','safe','backup')),
  admission_probability DECIMAL(5,2),
  match_score DECIMAL(5,2),
  rank_in_list INTEGER,
  reasoning TEXT,
  generated_at TIMESTAMPTZ DEFAULT NOW(),
  model_version VARCHAR(50)
);

CREATE INDEX idx_recommendations_profile ON recommendations(profile_id);

-- ============================================================
-- REVIEWS & RATINGS
-- ============================================================

CREATE TABLE college_reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  college_id UUID REFERENCES colleges(id),
  user_id UUID REFERENCES users(id),
  overall_rating DECIMAL(3,1) CHECK (overall_rating BETWEEN 1 AND 5),
  academics_rating DECIMAL(3,1),
  placement_rating DECIMAL(3,1),
  campus_rating DECIMAL(3,1),
  faculty_rating DECIMAL(3,1),
  hostel_rating DECIMAL(3,1),
  review_text TEXT,
  pros TEXT,
  cons TEXT,
  batch_year INTEGER,
  is_verified BOOLEAN DEFAULT FALSE,
  helpful_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- CHAT HISTORY
-- ============================================================

CREATE TABLE chat_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id),
  session_start TIMESTAMPTZ DEFAULT NOW(),
  session_end TIMESTAMPTZ,
  message_count INTEGER DEFAULT 0
);

CREATE TABLE chat_messages (
  id SERIAL PRIMARY KEY,
  session_id UUID REFERENCES chat_sessions(id),
  role VARCHAR(15) CHECK (role IN ('user','assistant')),
  content TEXT NOT NULL,
  tokens_used INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- SEED DATA
-- ============================================================

INSERT INTO boards (name, short_name, type) VALUES
  ('Central Board of Secondary Education','CBSE','central'),
  ('Indian Certificate of Secondary Education','ICSE','central'),
  ('Maharashtra State Board','MSBSHSE','state'),
  ('Karnataka PUC Board','KSEEB','state'),
  ('Tamil Nadu State Board','TNBSE','state'),
  ('UP Board','UPMSP','state'),
  ('West Bengal Board','WBCHSE','state'),
  ('Rajasthan Board','RBSE','state'),
  ('International Baccalaureate','IB','international');

INSERT INTO streams (name, short_name) VALUES
  ('Science (PCM)','PCM'),
  ('Science (PCB)','PCB'),
  ('Science (PCMB)','PCMB'),
  ('Commerce','COMM'),
  ('Arts / Humanities','ARTS');

INSERT INTO entrance_exams (name, short_name, score_type, max_score, conducting_body) VALUES
  ('Joint Entrance Examination Main','JEE Main','percentile',300,'NTA'),
  ('Joint Entrance Examination Advanced','JEE Advanced','rank',360,'IIT'),
  ('National Eligibility cum Entrance Test','NEET UG','score',720,'NTA'),
  ('Common University Entrance Test','CUET UG','score',800,'NTA'),
  ('Common Law Admission Test','CLAT','score',150,'CLAT Consortium'),
  ('National Institute of Design Entrance','NID','rank',NULL,'NID'),
  ('NIFT Entrance Test','NIFT','rank',NULL,'NIFT'),
  ('Symbiosis Entrance Test','SET','score',150,'Symbiosis'),
  ('Christ University Entrance Test','CUET (Christ)','score',100,'Christ University'),
  ('Management Aptitude Test','MAT','score',200,'AIMA');

INSERT INTO states (name, code) VALUES
  ('Maharashtra','MH'),('Karnataka','KA'),('Tamil Nadu','TN'),
  ('Delhi','DL'),('Uttar Pradesh','UP'),('Gujarat','GJ'),
  ('Rajasthan','RJ'),('West Bengal','WB'),('Telangana','TG'),
  ('Andhra Pradesh','AP'),('Punjab','PB'),('Haryana','HR'),
  ('Madhya Pradesh','MP'),('Kerala','KL'),('Bihar','BR');

-- ============================================================
-- VIEWS
-- ============================================================

CREATE OR REPLACE VIEW v_college_summary AS
SELECT
  c.id,
  c.name,
  c.college_type,
  c.nirf_rank,
  c.naac_grade,
  c.hostel_available,
  ci.name AS city,
  s.name AS state,
  s.code AS state_code,
  ROUND(AVG(p.avg_package_lpa),2) AS avg_package_lpa,
  ROUND(AVG(p.placement_pct),2) AS placement_pct,
  ROUND(AVG(r.overall_rating),2) AS avg_rating,
  COUNT(DISTINCT r.id) AS review_count
FROM colleges c
LEFT JOIN cities ci ON c.city_id = ci.id
LEFT JOIN states s ON ci.state_id = s.id
LEFT JOIN placements p ON p.college_id = c.id
LEFT JOIN college_reviews r ON r.college_id = c.id
WHERE c.is_active = TRUE
GROUP BY c.id, ci.name, s.name, s.code;

-- Trigger to update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER colleges_updated_at BEFORE UPDATE ON colleges
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON student_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
