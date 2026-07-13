-- AnimaLink Phase 1 Schema v1
-- Idempotent migration: safe to re-run on Supabase SQL Editor or `supabase db push`
-- Aligns with schema.sql + C-BARQ assessment columns

BEGIN;

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ---------------------------------------------------------------------------
-- Module B: Users & Pets
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS user_profile (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email VARCHAR(255) UNIQUE NOT NULL,
    auth_provider VARCHAR(20) NOT NULL DEFAULT 'EMAIL',
    line_user_id VARCHAR(255),
    create_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    delete_date TIMESTAMPTZ DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS pet_profile (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES user_profile(id) ON DELETE CASCADE,
    primary_breed_ids UUID[],
    name VARCHAR(50) NOT NULL,
    birth_date DATE,
    current_weight DECIMAL(5,2),
    gender VARCHAR(10),
    is_neutered BOOLEAN DEFAULT FALSE,
    create_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    delete_date TIMESTAMPTZ DEFAULT NULL
);

CREATE INDEX IF NOT EXISTS idx_pet_profile_user_id ON pet_profile(user_id);
CREATE INDEX IF NOT EXISTS idx_pet_profile_name ON pet_profile(name);

-- ---------------------------------------------------------------------------
-- Module C: Assessments & Daily Tracking
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS assessment_record (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pet_id UUID NOT NULL REFERENCES pet_profile(id) ON DELETE CASCADE,
    test_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    framework VARCHAR(20) DEFAULT 'C-BARQ',
  -- C-BARQ dimension scores (1-10)
    strangeraggr INT CHECK (strangeraggr IS NULL OR strangeraggr BETWEEN 1 AND 10),
    owneraggr INT CHECK (owneraggr IS NULL OR owneraggr BETWEEN 1 AND 10),
    dogaggr INT CHECK (dogaggr IS NULL OR dogaggr BETWEEN 1 AND 10),
    dogfear INT CHECK (dogfear IS NULL OR dogfear BETWEEN 1 AND 10),
    sepprobs INT CHECK (sepprobs IS NULL OR sepprobs BETWEEN 1 AND 10),
    excitability INT CHECK (excitability IS NULL OR excitability BETWEEN 1 AND 10),
    attachatten INT CHECK (attachatten IS NULL OR attachatten BETWEEN 1 AND 10),
    assessment_result JSONB,
  -- PRD 5-axis radar (nullable until mapped in Phase 2)
    score_sociability INT CHECK (score_sociability IS NULL OR score_sociability BETWEEN 1 AND 10),
    score_trainability INT CHECK (score_trainability IS NULL OR score_trainability BETWEEN 1 AND 10),
    score_energy INT CHECK (score_energy IS NULL OR score_energy BETWEEN 1 AND 10),
    score_alertness INT CHECK (score_alertness IS NULL OR score_alertness BETWEEN 1 AND 10),
    score_anxiety INT CHECK (score_anxiety IS NULL OR score_anxiety BETWEEN 1 AND 10),
    create_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    delete_date TIMESTAMPTZ DEFAULT NULL
);

CREATE INDEX IF NOT EXISTS idx_assessment_record_pet_id ON assessment_record(pet_id);

CREATE TABLE IF NOT EXISTS daily_behavior_record (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pet_id UUID NOT NULL REFERENCES pet_profile(id) ON DELETE CASCADE,
    record_time TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    category VARCHAR(20) NOT NULL,
    sub_category VARCHAR(50) NOT NULL,
    value_numeric DECIMAL(8,2),
    value_rating INT,
    visual_tag VARCHAR(50),
    emotion_tag VARCHAR(50),
    memo TEXT,
    data_source VARCHAR(20) DEFAULT 'MANUAL',
    status VARCHAR(20) DEFAULT 'active',
    create_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    delete_date TIMESTAMPTZ DEFAULT NULL
);

CREATE INDEX IF NOT EXISTS idx_daily_behavior_pet_id ON daily_behavior_record(pet_id);
CREATE INDEX IF NOT EXISTS idx_daily_behavior_record_time ON daily_behavior_record(record_time);

-- Phase 1 columns on existing tables (if tables pre-date migration)
ALTER TABLE assessment_record
    ADD COLUMN IF NOT EXISTS framework VARCHAR(20) DEFAULT 'C-BARQ',
    ADD COLUMN IF NOT EXISTS strangeraggr INT CHECK (strangeraggr IS NULL OR strangeraggr BETWEEN 1 AND 10),
    ADD COLUMN IF NOT EXISTS owneraggr INT CHECK (owneraggr IS NULL OR owneraggr BETWEEN 1 AND 10),
    ADD COLUMN IF NOT EXISTS dogaggr INT CHECK (dogaggr IS NULL OR dogaggr BETWEEN 1 AND 10),
    ADD COLUMN IF NOT EXISTS dogfear INT CHECK (dogfear IS NULL OR dogfear BETWEEN 1 AND 10),
    ADD COLUMN IF NOT EXISTS sepprobs INT CHECK (sepprobs IS NULL OR sepprobs BETWEEN 1 AND 10),
    ADD COLUMN IF NOT EXISTS excitability INT CHECK (excitability IS NULL OR excitability BETWEEN 1 AND 10),
    ADD COLUMN IF NOT EXISTS attachatten INT CHECK (attachatten IS NULL OR attachatten BETWEEN 1 AND 10),
    ADD COLUMN IF NOT EXISTS assessment_result JSONB,
    ADD COLUMN IF NOT EXISTS score_sociability INT CHECK (score_sociability IS NULL OR score_sociability BETWEEN 1 AND 10),
    ADD COLUMN IF NOT EXISTS score_trainability INT CHECK (score_trainability IS NULL OR score_trainability BETWEEN 1 AND 10),
    ADD COLUMN IF NOT EXISTS score_energy INT CHECK (score_energy IS NULL OR score_energy BETWEEN 1 AND 10),
    ADD COLUMN IF NOT EXISTS score_alertness INT CHECK (score_alertness IS NULL OR score_alertness BETWEEN 1 AND 10),
    ADD COLUMN IF NOT EXISTS score_anxiety INT CHECK (score_anxiety IS NULL OR score_anxiety BETWEEN 1 AND 10);

ALTER TABLE daily_behavior_record
    ADD COLUMN IF NOT EXISTS data_source VARCHAR(20) DEFAULT 'MANUAL',
    ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'active';

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

ALTER TABLE user_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE pet_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessment_record ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_behavior_record ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    CREATE POLICY user_profile_select_own ON user_profile
        FOR SELECT USING (auth.uid() = id);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE POLICY user_profile_insert_own ON user_profile
        FOR INSERT WITH CHECK (auth.uid() = id);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE POLICY user_profile_update_own ON user_profile
        FOR UPDATE USING (auth.uid() = id);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE POLICY pet_profile_all_own ON pet_profile
        FOR ALL USING (auth.uid() = user_id)
        WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE POLICY assessment_record_all_own ON assessment_record
        FOR ALL USING (
            EXISTS (
                SELECT 1 FROM pet_profile
                WHERE pet_profile.id = assessment_record.pet_id
                  AND pet_profile.user_id = auth.uid()
            )
        )
        WITH CHECK (
            EXISTS (
                SELECT 1 FROM pet_profile
                WHERE pet_profile.id = assessment_record.pet_id
                  AND pet_profile.user_id = auth.uid()
            )
        );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE POLICY daily_behavior_record_all_own ON daily_behavior_record
        FOR ALL USING (
            EXISTS (
                SELECT 1 FROM pet_profile
                WHERE pet_profile.id = daily_behavior_record.pet_id
                  AND pet_profile.user_id = auth.uid()
            )
        )
        WITH CHECK (
            EXISTS (
                SELECT 1 FROM pet_profile
                WHERE pet_profile.id = daily_behavior_record.pet_id
                  AND pet_profile.user_id = auth.uid()
            )
        );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ---------------------------------------------------------------------------
-- Benchmark seed (Mega) — run once after creating a test auth user
-- Replace :user_id and :email with your Supabase Auth user UUID / email
-- ---------------------------------------------------------------------------
-- INSERT INTO user_profile (id, email, auth_provider)
-- VALUES ('00000000-0000-0000-0000-000000000001', 'mega@animalink.test', 'EMAIL')
-- ON CONFLICT (id) DO NOTHING;
--
-- INSERT INTO pet_profile (user_id, name)
-- VALUES ('00000000-0000-0000-0000-000000000001', 'Mega')
-- ON CONFLICT DO NOTHING;

COMMIT;
