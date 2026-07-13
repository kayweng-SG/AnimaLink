-- AnimaLink Phase 2: Data Override, effective hourly, dynamic alerts, benchmark prep
-- Idempotent migration

BEGIN;

-- ---------------------------------------------------------------------------
-- Data Override audit trail
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS behavior_override (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pet_id UUID NOT NULL REFERENCES pet_profile(id) ON DELETE CASCADE,
    observation_id UUID REFERENCES behavior_observation(id) ON DELETE SET NULL,
    override_observation_id UUID REFERENCES behavior_observation(id) ON DELETE SET NULL,
    metric_key VARCHAR(50) NOT NULL,
    record_hour TIMESTAMPTZ NOT NULL,
    original_value JSONB NOT NULL,
    override_value JSONB NOT NULL,
    override_reason TEXT,
    overridden_by UUID NOT NULL REFERENCES user_profile(id) ON DELETE CASCADE,
    overridden_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_behavior_override_pet_id ON behavior_override(pet_id);
CREATE INDEX IF NOT EXISTS idx_behavior_override_record_hour ON behavior_override(pet_id, record_hour);

-- ---------------------------------------------------------------------------
-- Canonical effective values (hourly)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS behavior_effective_hourly (
    pet_id UUID NOT NULL REFERENCES pet_profile(id) ON DELETE CASCADE,
    record_hour TIMESTAMPTZ NOT NULL,
    record_date DATE NOT NULL,
    metric_key VARCHAR(50) NOT NULL,
    effective_value_numeric DECIMAL(8,2),
    effective_value_rating INT,
    winning_source VARCHAR(20) NOT NULL,
    winning_observation_id UUID REFERENCES behavior_observation(id) ON DELETE SET NULL,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (pet_id, record_hour, metric_key)
);

CREATE INDEX IF NOT EXISTS idx_behavior_effective_hourly_date
    ON behavior_effective_hourly(pet_id, record_date);

-- ---------------------------------------------------------------------------
-- Personal rolling baselines
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS pet_metric_baseline (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pet_id UUID NOT NULL REFERENCES pet_profile(id) ON DELETE CASCADE,
    metric_key VARCHAR(50) NOT NULL,
    window_days INT NOT NULL DEFAULT 14,
    baseline_mean DECIMAL(8,2) NOT NULL,
    baseline_std DECIMAL(8,2) DEFAULT 0,
    sample_count INT NOT NULL DEFAULT 0,
    computed_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (pet_id, metric_key, window_days)
);

CREATE INDEX IF NOT EXISTS idx_pet_metric_baseline_pet_id ON pet_metric_baseline(pet_id);

-- ---------------------------------------------------------------------------
-- Dynamic alert configuration (ops-tunable)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS alert_threshold_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    metric_key VARCHAR(50) NOT NULL,
    life_stage VARCHAR(20),
    breed_group VARCHAR(50),
    drop_percent_threshold DECIMAL(5,2) NOT NULL,
    rise_percent_threshold DECIMAL(5,2),
    is_active BOOLEAN DEFAULT TRUE,
    create_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_alert_threshold_config_metric
    ON alert_threshold_config(metric_key, life_stage);

-- ---------------------------------------------------------------------------
-- Alert events
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS alert_event (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pet_id UUID NOT NULL REFERENCES pet_profile(id) ON DELETE CASCADE,
    metric_key VARCHAR(50) NOT NULL,
    triggered_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    severity VARCHAR(20) NOT NULL DEFAULT 'warning'
        CHECK (severity IN ('info', 'warning', 'critical')),
    baseline_value DECIMAL(8,2) NOT NULL,
    current_value DECIMAL(8,2) NOT NULL,
    delta_percent DECIMAL(8,2) NOT NULL,
    threshold_config_id UUID REFERENCES alert_threshold_config(id) ON DELETE SET NULL,
    knowledge_article_id UUID,
    guidance_title VARCHAR(120),
    guidance_body TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'acknowledged', 'dismissed')),
    acknowledged_at TIMESTAMPTZ,
    create_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_alert_event_pet_status ON alert_event(pet_id, status);
CREATE INDEX IF NOT EXISTS idx_alert_event_triggered ON alert_event(triggered_at DESC);

-- ---------------------------------------------------------------------------
-- Knowledge base (emergency guidance for alerts)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS knowledge_document (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source VARCHAR(50) NOT NULL,
    locale VARCHAR(10) NOT NULL DEFAULT 'zh-TW',
    title VARCHAR(200) NOT NULL,
    body TEXT NOT NULL,
    topic VARCHAR(50) NOT NULL,
    species VARCHAR(20) DEFAULT 'dog',
    create_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------------------------
-- External benchmark (Phase 2 seed, Module 4 prep)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS benchmark_external (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    species VARCHAR(20) NOT NULL DEFAULT 'dog',
    breed_group VARCHAR(50) NOT NULL DEFAULT 'all',
    life_stage VARCHAR(20) NOT NULL,
    metric_key VARCHAR(50) NOT NULL,
    percentile_25 DECIMAL(8,2),
    percentile_50 DECIMAL(8,2) NOT NULL,
    percentile_75 DECIMAL(8,2),
    sample_label VARCHAR(100),
    create_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (species, breed_group, life_stage, metric_key)
);

-- ---------------------------------------------------------------------------
-- Seed: alert thresholds (age-dynamic per ADR)
-- ---------------------------------------------------------------------------

INSERT INTO alert_threshold_config (metric_key, life_stage, drop_percent_threshold, is_active)
VALUES
    ('activity_level', 'PUPPY', 35, TRUE),
    ('activity_level', 'ADULT', 25, TRUE),
    ('activity_level', 'SENIOR', 15, TRUE),
    ('emotion_level', 'PUPPY', 30, TRUE),
    ('emotion_level', 'ADULT', 25, TRUE),
    ('emotion_level', 'SENIOR', 20, TRUE)
ON CONFLICT DO NOTHING;

-- Re-seed with explicit handling (table has no unique on combo except id)
DELETE FROM alert_threshold_config
WHERE metric_key IN ('activity_level', 'emotion_level')
  AND life_stage IN ('PUPPY', 'ADULT', 'SENIOR');

INSERT INTO alert_threshold_config (metric_key, life_stage, drop_percent_threshold, is_active)
VALUES
    ('activity_level', 'PUPPY', 35, TRUE),
    ('activity_level', 'ADULT', 25, TRUE),
    ('activity_level', 'SENIOR', 15, TRUE),
    ('emotion_level', 'PUPPY', 30, TRUE),
    ('emotion_level', 'ADULT', 25, TRUE),
    ('emotion_level', 'SENIOR', 20, TRUE);

-- ---------------------------------------------------------------------------
-- Seed: knowledge documents (zh-TW emergency guidance)
-- ---------------------------------------------------------------------------

INSERT INTO knowledge_document (id, source, locale, title, body, topic, species)
VALUES
    (
        'a1000000-0000-4000-8000-000000000001',
        'animalink_clinical',
        'zh-TW',
        '活動量異常下降：居家觀察指引',
        '若寵物活動量明顯低於個人基準，請先確認是否發燒、跛行、食慾下降或疼痛表現。24 小時內限制劇烈運動，提供安靜休息空間，並記錄飲水與排泄。若合併嘔吐、血便或精神極差，請盡快聯繫獸醫。',
        'activity_drop',
        'dog'
    ),
    (
        'a1000000-0000-4000-8000-000000000002',
        'animalink_clinical',
        'zh-TW',
        '情緒指標異常：壓力與焦慮初判',
        '情緒分數持續偏低可能與環境壓力、分離焦慮或身體不適有關。請減少刺激源（噪音、陌生人、強迫互動），提供熟悉氣味與安全窩點。若伴隨食慾廢絕超過 24 小時或自傷行為，請預約行為獸醫或家庭獸醫評估。',
        'emotion_drop',
        'dog'
    )
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Seed: external benchmark (illustrative norms)
-- ---------------------------------------------------------------------------

INSERT INTO benchmark_external (species, breed_group, life_stage, metric_key, percentile_25, percentile_50, percentile_75, sample_label)
VALUES
    ('dog', 'all', 'PUPPY', 'activity_level', 2.5, 3.5, 4.5, 'literature_norm_v1'),
    ('dog', 'all', 'ADULT', 'activity_level', 3.0, 4.0, 5.0, 'literature_norm_v1'),
    ('dog', 'all', 'SENIOR', 'activity_level', 2.0, 3.0, 4.0, 'literature_norm_v1'),
    ('dog', 'all', 'PUPPY', 'emotion_level', 3.0, 4.0, 5.0, 'literature_norm_v1'),
    ('dog', 'all', 'ADULT', 'emotion_level', 3.0, 4.0, 5.0, 'literature_norm_v1'),
    ('dog', 'all', 'SENIOR', 'emotion_level', 2.5, 3.5, 4.5, 'literature_norm_v1')
ON CONFLICT (species, breed_group, life_stage, metric_key) DO UPDATE
SET percentile_25 = EXCLUDED.percentile_25,
    percentile_50 = EXCLUDED.percentile_50,
    percentile_75 = EXCLUDED.percentile_75,
    sample_label = EXCLUDED.sample_label;

-- Link knowledge FK after documents exist
DO $$ BEGIN
    ALTER TABLE alert_event
        ADD CONSTRAINT alert_event_knowledge_fk
        FOREIGN KEY (knowledge_article_id) REFERENCES knowledge_document(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

ALTER TABLE behavior_override ENABLE ROW LEVEL SECURITY;
ALTER TABLE behavior_effective_hourly ENABLE ROW LEVEL SECURITY;
ALTER TABLE pet_metric_baseline ENABLE ROW LEVEL SECURITY;
ALTER TABLE alert_threshold_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE alert_event ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_document ENABLE ROW LEVEL SECURITY;
ALTER TABLE benchmark_external ENABLE ROW LEVEL SECURITY;

-- behavior_override
DO $$ BEGIN
    CREATE POLICY behavior_override_all_bound ON behavior_override
        FOR ALL USING (
            EXISTS (
                SELECT 1 FROM pet_user_binding b
                WHERE b.pet_id = behavior_override.pet_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        )
        WITH CHECK (
            EXISTS (
                SELECT 1 FROM pet_user_binding b
                WHERE b.pet_id = behavior_override.pet_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- behavior_effective_hourly
DO $$ BEGIN
    CREATE POLICY behavior_effective_hourly_all_bound ON behavior_effective_hourly
        FOR ALL USING (
            EXISTS (
                SELECT 1 FROM pet_user_binding b
                WHERE b.pet_id = behavior_effective_hourly.pet_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        )
        WITH CHECK (
            EXISTS (
                SELECT 1 FROM pet_user_binding b
                WHERE b.pet_id = behavior_effective_hourly.pet_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- pet_metric_baseline
DO $$ BEGIN
    CREATE POLICY pet_metric_baseline_all_bound ON pet_metric_baseline
        FOR ALL USING (
            EXISTS (
                SELECT 1 FROM pet_user_binding b
                WHERE b.pet_id = pet_metric_baseline.pet_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        )
        WITH CHECK (
            EXISTS (
                SELECT 1 FROM pet_user_binding b
                WHERE b.pet_id = pet_metric_baseline.pet_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- alert_threshold_config (read-only for authenticated users)
DO $$ BEGIN
    CREATE POLICY alert_threshold_config_select_auth ON alert_threshold_config
        FOR SELECT TO authenticated USING (is_active = TRUE);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- alert_event
DO $$ BEGIN
    CREATE POLICY alert_event_select_bound ON alert_event
        FOR SELECT USING (
            EXISTS (
                SELECT 1 FROM pet_user_binding b
                WHERE b.pet_id = alert_event.pet_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE POLICY alert_event_insert_bound ON alert_event
        FOR INSERT WITH CHECK (
            EXISTS (
                SELECT 1 FROM pet_user_binding b
                WHERE b.pet_id = alert_event.pet_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE POLICY alert_event_update_bound ON alert_event
        FOR UPDATE USING (
            EXISTS (
                SELECT 1 FROM pet_user_binding b
                WHERE b.pet_id = alert_event.pet_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- knowledge_document (read-only)
DO $$ BEGIN
    CREATE POLICY knowledge_document_select_auth ON knowledge_document
        FOR SELECT TO authenticated USING (TRUE);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- benchmark_external (read-only)
DO $$ BEGIN
    CREATE POLICY benchmark_external_select_auth ON benchmark_external
        FOR SELECT TO authenticated USING (TRUE);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Enable Realtime for alert_event (best-effort)
DO $$ BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE alert_event;
EXCEPTION WHEN duplicate_object THEN NULL;
WHEN others THEN NULL;
END $$;

COMMIT;
