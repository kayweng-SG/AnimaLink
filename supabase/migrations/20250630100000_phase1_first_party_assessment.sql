-- AnimaLink Phase 1: 1st-Party assessment granularity + behavior_observation (hourly-ready)
-- Idempotent migration

BEGIN;

-- ---------------------------------------------------------------------------
-- Assessment session / per-question responses / PET-MBTI profile
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS assessment_session (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pet_id UUID NOT NULL REFERENCES pet_profile(id) ON DELETE CASCADE,
    framework VARCHAR(30) NOT NULL DEFAULT 'C-BARQ',
    status VARCHAR(20) NOT NULL DEFAULT 'in_progress'
        CHECK (status IN ('in_progress', 'completed', 'abandoned')),
    started_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMPTZ,
    created_by UUID REFERENCES user_profile(id) ON DELETE SET NULL,
    create_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    delete_date TIMESTAMPTZ DEFAULT NULL
);

CREATE INDEX IF NOT EXISTS idx_assessment_session_pet_id ON assessment_session(pet_id);
CREATE INDEX IF NOT EXISTS idx_assessment_session_status ON assessment_session(status);

CREATE TABLE IF NOT EXISTS assessment_response (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES assessment_session(id) ON DELETE CASCADE,
    question_id VARCHAR(50) NOT NULL,
    question_framework VARCHAR(20) NOT NULL DEFAULT 'C-BARQ',
    response_value INT NOT NULL CHECK (response_value BETWEEN 0 AND 10),
    answered_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (session_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_assessment_response_session_id ON assessment_response(session_id);

CREATE TABLE IF NOT EXISTS pet_mbti_profile (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pet_id UUID NOT NULL REFERENCES pet_profile(id) ON DELETE CASCADE,
    mbti_type VARCHAR(16) NOT NULL,
    dimension_scores JSONB NOT NULL DEFAULT '{}',
    derived_from_session_id UUID REFERENCES assessment_session(id) ON DELETE SET NULL,
    effective_from TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    effective_to TIMESTAMPTZ DEFAULT NULL,
    create_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_pet_mbti_profile_pet_id ON pet_mbti_profile(pet_id);
CREATE INDEX IF NOT EXISTS idx_pet_mbti_profile_current
    ON pet_mbti_profile(pet_id)
    WHERE effective_to IS NULL;

-- Link assessment_record to session + PET-MBTI summary fields
ALTER TABLE assessment_record
    ADD COLUMN IF NOT EXISTS session_id UUID REFERENCES assessment_session(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS pet_mbti_type VARCHAR(16),
    ADD COLUMN IF NOT EXISTS ai_report_status VARCHAR(20) DEFAULT 'pending'
        CHECK (ai_report_status IN ('pending', 'streaming', 'completed', 'failed'));

CREATE INDEX IF NOT EXISTS idx_assessment_record_session_id ON assessment_record(session_id);

-- ---------------------------------------------------------------------------
-- Behavior observation (hourly granularity, 1st-party raw layer)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS behavior_observation (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pet_id UUID NOT NULL REFERENCES pet_profile(id) ON DELETE CASCADE,
    observed_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    record_hour TIMESTAMPTZ NOT NULL,
    record_date DATE NOT NULL,
    metric_key VARCHAR(50) NOT NULL,
    category VARCHAR(20) NOT NULL,
    sub_category VARCHAR(50) NOT NULL,
    value_numeric DECIMAL(8,2),
    value_rating INT,
    value_json JSONB,
    visual_tag VARCHAR(50),
    emotion_tag VARCHAR(50),
    memo TEXT,
    data_source VARCHAR(20) NOT NULL DEFAULT 'manual'
        CHECK (data_source IN ('manual', 'iot', 'assessment', 'ai_inferred')),
    verification_status VARCHAR(20) NOT NULL DEFAULT 'raw'
        CHECK (verification_status IN ('raw', 'human_verified', 'superseded')),
    source_metadata JSONB DEFAULT '{}',
    created_by UUID REFERENCES user_profile(id) ON DELETE SET NULL,
    status VARCHAR(20) DEFAULT 'active',
    create_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    delete_date TIMESTAMPTZ DEFAULT NULL
);

CREATE INDEX IF NOT EXISTS idx_behavior_observation_pet_id ON behavior_observation(pet_id);
CREATE INDEX IF NOT EXISTS idx_behavior_observation_record_hour
    ON behavior_observation(pet_id, record_hour);
CREATE INDEX IF NOT EXISTS idx_behavior_observation_record_date
    ON behavior_observation(pet_id, record_date);

-- Extend legacy daily_behavior_record for hourly fields (backward compat reads)
ALTER TABLE daily_behavior_record
    ADD COLUMN IF NOT EXISTS record_hour TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS record_date DATE,
    ADD COLUMN IF NOT EXISTS metric_key VARCHAR(50),
    ADD COLUMN IF NOT EXISTS verification_status VARCHAR(20) DEFAULT 'raw',
    ADD COLUMN IF NOT EXISTS source_metadata JSONB DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES user_profile(id) ON DELETE SET NULL;

-- Backfill hourly columns on existing daily rows
UPDATE daily_behavior_record
SET
    record_hour = date_trunc('hour', COALESCE(record_time, create_date, CURRENT_TIMESTAMP)),
    record_date = (COALESCE(record_time, create_date, CURRENT_TIMESTAMP))::date,
    metric_key = COALESCE(metric_key, lower(sub_category))
WHERE record_hour IS NULL;

-- ---------------------------------------------------------------------------
-- Streak milestone (7-day unlock)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS streak_milestone (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pet_id UUID NOT NULL REFERENCES pet_profile(id) ON DELETE CASCADE,
    milestone_type VARCHAR(30) NOT NULL,
    unlocked_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    reward_content_id VARCHAR(50),
    expires_at TIMESTAMPTZ,
    UNIQUE (pet_id, milestone_type)
);

CREATE INDEX IF NOT EXISTS idx_streak_milestone_pet_id ON streak_milestone(pet_id);

-- Backfill behavior_observation from legacy daily_behavior_record (one-time)
INSERT INTO behavior_observation (
    pet_id,
    observed_at,
    record_hour,
    record_date,
    metric_key,
    category,
    sub_category,
    value_numeric,
    value_rating,
    visual_tag,
    emotion_tag,
    memo,
    data_source,
    verification_status,
    source_metadata,
    status,
    create_date,
    delete_date
)
SELECT
    d.pet_id,
    COALESCE(d.record_time, d.create_date, CURRENT_TIMESTAMP),
    COALESCE(d.record_hour, date_trunc('hour', COALESCE(d.record_time, d.create_date, CURRENT_TIMESTAMP))),
    COALESCE(d.record_date, (COALESCE(d.record_time, d.create_date, CURRENT_TIMESTAMP))::date),
    COALESCE(d.metric_key, lower(d.sub_category)),
    d.category,
    d.sub_category,
    d.value_numeric,
    d.value_rating,
    d.visual_tag,
    d.emotion_tag,
    d.memo,
    lower(COALESCE(d.data_source, 'manual')),
    COALESCE(d.verification_status, 'raw'),
    COALESCE(d.source_metadata, '{}'),
    COALESCE(d.status, 'active'),
    d.create_date,
    d.delete_date
FROM daily_behavior_record d
WHERE d.pet_id IS NOT NULL
  AND EXISTS (
      SELECT 1 FROM pet_profile p WHERE p.id = d.pet_id
  )
  AND NOT EXISTS (
      SELECT 1 FROM behavior_observation b
      WHERE b.pet_id = d.pet_id
        AND b.observed_at = COALESCE(d.record_time, d.create_date, CURRENT_TIMESTAMP)
        AND b.sub_category = d.sub_category
  );

-- ---------------------------------------------------------------------------
-- pet_profile: life stage / locale prep (Phase 2 alert & RAG)
-- ---------------------------------------------------------------------------

ALTER TABLE pet_profile
    ADD COLUMN IF NOT EXISTS species VARCHAR(20) DEFAULT 'dog',
    ADD COLUMN IF NOT EXISTS life_stage VARCHAR(20),
    ADD COLUMN IF NOT EXISTS locale VARCHAR(10) DEFAULT 'zh-TW';

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

ALTER TABLE assessment_session ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessment_response ENABLE ROW LEVEL SECURITY;
ALTER TABLE pet_mbti_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE behavior_observation ENABLE ROW LEVEL SECURITY;
ALTER TABLE streak_milestone ENABLE ROW LEVEL SECURITY;

-- assessment_session
DO $$ BEGIN
    CREATE POLICY assessment_session_all_bound ON assessment_session
        FOR ALL USING (
            EXISTS (
                SELECT 1 FROM pet_user_binding b
                WHERE b.pet_id = assessment_session.pet_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        )
        WITH CHECK (
            EXISTS (
                SELECT 1 FROM pet_user_binding b
                WHERE b.pet_id = assessment_session.pet_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- assessment_response (via session → pet binding)
DO $$ BEGIN
    CREATE POLICY assessment_response_all_bound ON assessment_response
        FOR ALL USING (
            EXISTS (
                SELECT 1 FROM assessment_session s
                JOIN pet_user_binding b ON b.pet_id = s.pet_id
                WHERE s.id = assessment_response.session_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        )
        WITH CHECK (
            EXISTS (
                SELECT 1 FROM assessment_session s
                JOIN pet_user_binding b ON b.pet_id = s.pet_id
                WHERE s.id = assessment_response.session_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- pet_mbti_profile
DO $$ BEGIN
    CREATE POLICY pet_mbti_profile_all_bound ON pet_mbti_profile
        FOR ALL USING (
            EXISTS (
                SELECT 1 FROM pet_user_binding b
                WHERE b.pet_id = pet_mbti_profile.pet_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        )
        WITH CHECK (
            EXISTS (
                SELECT 1 FROM pet_user_binding b
                WHERE b.pet_id = pet_mbti_profile.pet_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- behavior_observation
DO $$ BEGIN
    CREATE POLICY behavior_observation_all_bound ON behavior_observation
        FOR ALL USING (
            EXISTS (
                SELECT 1 FROM pet_user_binding b
                WHERE b.pet_id = behavior_observation.pet_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        )
        WITH CHECK (
            EXISTS (
                SELECT 1 FROM pet_user_binding b
                WHERE b.pet_id = behavior_observation.pet_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- streak_milestone
DO $$ BEGIN
    CREATE POLICY streak_milestone_all_bound ON streak_milestone
        FOR ALL USING (
            EXISTS (
                SELECT 1 FROM pet_user_binding b
                WHERE b.pet_id = streak_milestone.pet_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        )
        WITH CHECK (
            EXISTS (
                SELECT 1 FROM pet_user_binding b
                WHERE b.pet_id = streak_milestone.pet_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

COMMIT;
