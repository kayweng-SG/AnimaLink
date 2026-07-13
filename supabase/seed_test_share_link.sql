-- AnimaLink：建立一筆 48h 測試分享連結（用你的第一隻綁定寵物）
-- 在 Supabase SQL Editor 執行後，複製輸出的 share_url 到瀏覽器開啟

DO $$
DECLARE
  v_pet_id UUID;
  v_user_id UUID;
  v_link_id UUID;
  v_token TEXT := 'devtest' || substr(md5(random()::text), 1, 40);
  v_expires TIMESTAMPTZ := CURRENT_TIMESTAMP + INTERVAL '48 hours';
BEGIN
  SELECT b.pet_id, b.user_id
  INTO v_pet_id, v_user_id
  FROM pet_user_binding b
  WHERE b.delete_date IS NULL
  ORDER BY b.create_date ASC
  LIMIT 1;

  IF v_pet_id IS NULL THEN
    RAISE EXCEPTION '找不到綁定寵物，請先登入 App 註冊並建立 Mega';
  END IF;

  INSERT INTO share_link (pet_id, share_token, expires_at, scope, created_by)
  VALUES (
    v_pet_id,
    v_token,
    v_expires,
    '{"includePetProfile":true,"includeAssessment":true,"includeBehaviorSummary":true,"includeAlerts":true,"includeOwnerInfo":false,"dateRangeStart":"2026-06-01","dateRangeEnd":"2026-07-02"}'::jsonb,
    v_user_id
  )
  RETURNING id INTO v_link_id;

  INSERT INTO share_snapshot (share_link_id, payload)
  VALUES (
    v_link_id,
    jsonb_build_object(
      'version', 1,
      'generatedAt', CURRENT_TIMESTAMP,
      'pet', jsonb_build_object(
        'name', (SELECT name FROM pet_profile WHERE id = v_pet_id),
        'breedLabel', (SELECT breed_name_zh FROM pet_profile WHERE id = v_pet_id),
        'lifeStage', 'ADULT',
        'species', 'dog',
        'birthDate', (SELECT birth_date FROM pet_profile WHERE id = v_pet_id),
        'currentWeightKg', (SELECT current_weight FROM pet_profile WHERE id = v_pet_id)
      ),
      'assessment', jsonb_build_object(
        'mbtiType', (SELECT mbti_type FROM pet_mbti_profile WHERE pet_id = v_pet_id AND effective_to IS NULL ORDER BY effective_from DESC LIMIT 1),
        'framework', 'C-BARQ',
        'completedAt', (SELECT test_date FROM assessment_record WHERE pet_id = v_pet_id ORDER BY test_date DESC LIMIT 1)
      ),
      'behaviorSummary', jsonb_build_object(
        'dateRangeStart', '2026-06-01',
        'dateRangeEnd', '2026-07-02',
        'avgActivityLevel', 3.5,
        'avgEmotionLevel', 4.0,
        'checkInDays', 3
      ),
      'alerts', '[]'::jsonb,
      'owner', NULL
    )
  );

  RAISE NOTICE 'share_token: %', v_token;
  RAISE NOTICE 'expires_at: %', v_expires;
  RAISE NOTICE 'local_url: http://localhost:5173/share/%', v_token;
END $$;

-- 驗證 RPC（將下方 token 換成上面 NOTICE 印出的值）
-- SELECT get_share_snapshot('你的token');
