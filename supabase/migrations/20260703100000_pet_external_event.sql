-- Phase 5: 外部事件標註（模組 3 行為趨勢交叉比對）
BEGIN;

CREATE TABLE IF NOT EXISTS pet_external_event (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    pet_id uuid NOT NULL REFERENCES pet_profile(id) ON DELETE CASCADE,
    event_date date NOT NULL,
    event_type text NOT NULL CHECK (
        event_type IN (
            'vet_visit',
            'fireworks',
            'guest',
            'travel',
            'grooming',
            'other'
        )
    ),
    note text,
    created_by uuid REFERENCES user_profile(id) ON DELETE SET NULL,
    create_date timestamptz NOT NULL DEFAULT now(),
    delete_date timestamptz
);

CREATE INDEX IF NOT EXISTS idx_pet_external_event_pet_date
    ON pet_external_event(pet_id, event_date DESC)
    WHERE delete_date IS NULL;

ALTER TABLE pet_external_event ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    CREATE POLICY pet_external_event_all_bound ON pet_external_event
        FOR ALL USING (
            delete_date IS NULL
            AND EXISTS (
                SELECT 1 FROM pet_user_binding b
                WHERE b.pet_id = pet_external_event.pet_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        )
        WITH CHECK (
            EXISTS (
                SELECT 1 FROM pet_user_binding b
                WHERE b.pet_id = pet_external_event.pet_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

COMMIT;
