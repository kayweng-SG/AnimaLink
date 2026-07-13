-- Many-to-many: one account ↔ many pets, one pet ↔ many accounts
-- Migrates existing pet_profile.user_id into pet_user_binding

BEGIN;

CREATE TABLE IF NOT EXISTS pet_user_binding (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pet_id UUID NOT NULL REFERENCES pet_profile(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES user_profile(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL DEFAULT 'MEMBER',
    create_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    delete_date TIMESTAMPTZ DEFAULT NULL,
    UNIQUE (pet_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_pet_user_binding_user_id ON pet_user_binding(user_id);
CREATE INDEX IF NOT EXISTS idx_pet_user_binding_pet_id ON pet_user_binding(pet_id);

-- Backfill bindings from legacy pet_profile.user_id
INSERT INTO pet_user_binding (pet_id, user_id, role)
SELECT id, user_id, 'PRIMARY'
FROM pet_profile
WHERE user_id IS NOT NULL
ON CONFLICT (pet_id, user_id) DO NOTHING;

-- pet_profile.user_id retained as creator / primary account for new inserts
ALTER TABLE pet_profile
    ALTER COLUMN user_id DROP NOT NULL;

-- ---------------------------------------------------------------------------
-- Row Level Security: pet_user_binding
-- ---------------------------------------------------------------------------

ALTER TABLE pet_user_binding ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    CREATE POLICY pet_user_binding_select_own ON pet_user_binding
        FOR SELECT USING (
            auth.uid() = user_id
            AND delete_date IS NULL
        );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE POLICY pet_user_binding_insert_self ON pet_user_binding
        FOR INSERT WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ---------------------------------------------------------------------------
-- Replace pet_profile RLS (binding-aware)
-- ---------------------------------------------------------------------------

DROP POLICY IF EXISTS pet_profile_all_own ON pet_profile;

DO $$ BEGIN
    CREATE POLICY pet_profile_select_bound ON pet_profile
        FOR SELECT USING (
            EXISTS (
                SELECT 1 FROM pet_user_binding b
                WHERE b.pet_id = pet_profile.id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
            OR auth.uid() = user_id
        );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE POLICY pet_profile_insert_creator ON pet_profile
        FOR INSERT WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE POLICY pet_profile_update_bound ON pet_profile
        FOR UPDATE USING (
            EXISTS (
                SELECT 1 FROM pet_user_binding b
                WHERE b.pet_id = pet_profile.id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ---------------------------------------------------------------------------
-- Replace assessment_record + daily_behavior_record RLS (binding-aware)
-- ---------------------------------------------------------------------------

DROP POLICY IF EXISTS assessment_record_all_own ON assessment_record;

DO $$ BEGIN
    CREATE POLICY assessment_record_all_bound ON assessment_record
        FOR ALL USING (
            EXISTS (
                SELECT 1 FROM pet_user_binding b
                WHERE b.pet_id = assessment_record.pet_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        )
        WITH CHECK (
            EXISTS (
                SELECT 1 FROM pet_user_binding b
                WHERE b.pet_id = assessment_record.pet_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DROP POLICY IF EXISTS daily_behavior_record_all_own ON daily_behavior_record;

DO $$ BEGIN
    CREATE POLICY daily_behavior_record_all_bound ON daily_behavior_record
        FOR ALL USING (
            EXISTS (
                SELECT 1 FROM pet_user_binding b
                WHERE b.pet_id = daily_behavior_record.pet_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        )
        WITH CHECK (
            EXISTS (
                SELECT 1 FROM pet_user_binding b
                WHERE b.pet_id = daily_behavior_record.pet_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

COMMIT;
