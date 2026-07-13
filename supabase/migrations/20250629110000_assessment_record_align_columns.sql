-- Align assessment_record with Phase 1 schema when table pre-dates v1 migration.
-- Safe to re-run: uses ADD COLUMN IF NOT EXISTS.

BEGIN;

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
    ADD COLUMN IF NOT EXISTS score_anxiety INT CHECK (score_anxiety IS NULL OR score_anxiety BETWEEN 1 AND 10),
    ADD COLUMN IF NOT EXISTS test_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN IF NOT EXISTS create_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN IF NOT EXISTS delete_date TIMESTAMPTZ DEFAULT NULL;

COMMIT;
