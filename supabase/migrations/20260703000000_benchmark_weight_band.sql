-- ---------------------------------------------------------------------------
-- Global Benchmarking：新增體重帶 (weight_band) 維度
-- 讓常模對比可依「生命階段 × 體重帶」分組，較全品種合併更貼近生理實況。
-- 體重帶定義（傳統規則，非 LLM）：
--   SMALL  < 10kg / MEDIUM 10–25kg / LARGE 25–45kg / GIANT > 45kg / all 全體
-- ---------------------------------------------------------------------------

BEGIN;

-- 1. 新增 weight_band 欄位（既有列預設 'all'，向後相容）
ALTER TABLE benchmark_external
    ADD COLUMN IF NOT EXISTS weight_band VARCHAR(20) NOT NULL DEFAULT 'all';

-- 2. 唯一鍵改為包含 weight_band
--    先動態移除所有「未包含 weight_band」的既有唯一鍵（名稱可能被 Postgres 截斷），
--    再建立含 weight_band 的新唯一鍵。
DO $$
DECLARE
    v_conname TEXT;
    v_weight_band_attnum SMALLINT;
BEGIN
    SELECT attnum INTO v_weight_band_attnum
    FROM pg_attribute
    WHERE attrelid = 'benchmark_external'::regclass
      AND attname = 'weight_band'
      AND NOT attisdropped;

    FOR v_conname IN
        SELECT conname
        FROM pg_constraint
        WHERE conrelid = 'benchmark_external'::regclass
          AND contype = 'u'
          AND NOT (v_weight_band_attnum = ANY (conkey))
    LOOP
        EXECUTE format(
            'ALTER TABLE benchmark_external DROP CONSTRAINT %I',
            v_conname
        );
    END LOOP;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'benchmark_external_norm_unique'
    ) THEN
        ALTER TABLE benchmark_external
            ADD CONSTRAINT benchmark_external_norm_unique
            UNIQUE (species, breed_group, life_stage, weight_band, metric_key);
    END IF;
END$$;

-- 3. 種入體重帶專屬 activity_level 常模（illustrative literature norm v2）
--    情緒指標 (emotion_level) 生理上與體重關聯較弱，維持 weight_band = 'all'。
INSERT INTO benchmark_external
    (species, breed_group, life_stage, weight_band, metric_key, percentile_25, percentile_50, percentile_75, sample_label)
VALUES
    -- 幼犬
    ('dog', 'all', 'PUPPY',  'SMALL',  'activity_level', 3.0, 4.0, 4.8, 'literature_norm_v2'),
    ('dog', 'all', 'PUPPY',  'MEDIUM', 'activity_level', 3.2, 4.2, 5.0, 'literature_norm_v2'),
    ('dog', 'all', 'PUPPY',  'LARGE',  'activity_level', 3.0, 4.0, 4.8, 'literature_norm_v2'),
    ('dog', 'all', 'PUPPY',  'GIANT',  'activity_level', 2.5, 3.5, 4.5, 'literature_norm_v2'),
    -- 成犬
    ('dog', 'all', 'ADULT',  'SMALL',  'activity_level', 3.0, 4.0, 4.8, 'literature_norm_v2'),
    ('dog', 'all', 'ADULT',  'MEDIUM', 'activity_level', 3.2, 4.2, 5.2, 'literature_norm_v2'),
    ('dog', 'all', 'ADULT',  'LARGE',  'activity_level', 3.0, 4.0, 5.0, 'literature_norm_v2'),
    ('dog', 'all', 'ADULT',  'GIANT',  'activity_level', 2.2, 3.2, 4.2, 'literature_norm_v2'),
    -- 高齡
    ('dog', 'all', 'SENIOR', 'SMALL',  'activity_level', 2.2, 3.2, 4.2, 'literature_norm_v2'),
    ('dog', 'all', 'SENIOR', 'MEDIUM', 'activity_level', 2.0, 3.0, 4.0, 'literature_norm_v2'),
    ('dog', 'all', 'SENIOR', 'LARGE',  'activity_level', 1.8, 2.8, 3.8, 'literature_norm_v2'),
    ('dog', 'all', 'SENIOR', 'GIANT',  'activity_level', 1.5, 2.5, 3.5, 'literature_norm_v2')
ON CONFLICT (species, breed_group, life_stage, weight_band, metric_key) DO UPDATE
SET percentile_25 = EXCLUDED.percentile_25,
    percentile_50 = EXCLUDED.percentile_50,
    percentile_75 = EXCLUDED.percentile_75,
    sample_label = EXCLUDED.sample_label;

COMMIT;
