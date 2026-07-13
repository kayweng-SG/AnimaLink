-- 品種體型分層常模（small / medium / large），供 Global Benchmarking 對比

BEGIN;

INSERT INTO benchmark_external
    (species, breed_group, life_stage, weight_band, metric_key, percentile_25, percentile_50, percentile_75, sample_label)
VALUES
    ('dog', 'small',  'PUPPY',  'all', 'activity_level', 3.2, 4.2, 5.0, 'breed_size_norm_v1'),
    ('dog', 'small',  'ADULT',  'all', 'activity_level', 3.0, 4.0, 4.8, 'breed_size_norm_v1'),
    ('dog', 'small',  'SENIOR', 'all', 'activity_level', 2.2, 3.2, 4.0, 'breed_size_norm_v1'),
    ('dog', 'small',  'PUPPY',  'all', 'emotion_level',  3.0, 4.0, 4.8, 'breed_size_norm_v1'),
    ('dog', 'small',  'ADULT',  'all', 'emotion_level',  3.2, 4.2, 5.0, 'breed_size_norm_v1'),
    ('dog', 'small',  'SENIOR', 'all', 'emotion_level',  2.8, 3.8, 4.6, 'breed_size_norm_v1'),

    ('dog', 'medium', 'PUPPY',  'all', 'activity_level', 3.4, 4.4, 5.2, 'breed_size_norm_v1'),
    ('dog', 'medium', 'ADULT',  'all', 'activity_level', 3.2, 4.2, 5.2, 'breed_size_norm_v1'),
    ('dog', 'medium', 'SENIOR', 'all', 'activity_level', 2.0, 3.0, 4.0, 'breed_size_norm_v1'),
    ('dog', 'medium', 'PUPPY',  'all', 'emotion_level',  3.1, 4.1, 4.9, 'breed_size_norm_v1'),
    ('dog', 'medium', 'ADULT',  'all', 'emotion_level',  3.0, 4.0, 4.8, 'breed_size_norm_v1'),
    ('dog', 'medium', 'SENIOR', 'all', 'emotion_level',  2.6, 3.6, 4.4, 'breed_size_norm_v1'),

    ('dog', 'large',  'PUPPY',  'all', 'activity_level', 3.0, 4.0, 5.0, 'breed_size_norm_v1'),
    ('dog', 'large',  'ADULT',  'all', 'activity_level', 3.0, 4.0, 5.0, 'breed_size_norm_v1'),
    ('dog', 'large',  'SENIOR', 'all', 'activity_level', 1.8, 2.8, 3.8, 'breed_size_norm_v1'),
    ('dog', 'large',  'PUPPY',  'all', 'emotion_level',  2.9, 3.9, 4.7, 'breed_size_norm_v1'),
    ('dog', 'large',  'ADULT',  'all', 'emotion_level',  2.8, 3.8, 4.6, 'breed_size_norm_v1'),
    ('dog', 'large',  'SENIOR', 'all', 'emotion_level',  2.5, 3.5, 4.3, 'breed_size_norm_v1')
ON CONFLICT (species, breed_group, life_stage, weight_band, metric_key) DO UPDATE
SET percentile_25 = EXCLUDED.percentile_25,
    percentile_50 = EXCLUDED.percentile_50,
    percentile_75 = EXCLUDED.percentile_75,
    sample_label = EXCLUDED.sample_label;

COMMIT;

NOTIFY pgrst, 'reload schema';
