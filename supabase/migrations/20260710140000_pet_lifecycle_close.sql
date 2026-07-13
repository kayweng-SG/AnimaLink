-- 寵物關閉（過世／走失／送養／回老家）：保留歷史紀錄，首頁隱藏、我的寵物可查看

BEGIN;

ALTER TABLE pet_profile
  ADD COLUMN IF NOT EXISTS lifecycle_status TEXT NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS closed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS closed_reason TEXT,
  ADD COLUMN IF NOT EXISTS closed_reason_note TEXT,
  ADD COLUMN IF NOT EXISTS closed_by UUID REFERENCES user_profile(id);

ALTER TABLE pet_profile
  DROP CONSTRAINT IF EXISTS pet_profile_lifecycle_status_check;

ALTER TABLE pet_profile
  ADD CONSTRAINT pet_profile_lifecycle_status_check
  CHECK (lifecycle_status IN ('active', 'closed'));

ALTER TABLE pet_profile
  DROP CONSTRAINT IF EXISTS pet_profile_closed_reason_check;

ALTER TABLE pet_profile
  ADD CONSTRAINT pet_profile_closed_reason_check
  CHECK (
    closed_reason IS NULL
    OR closed_reason IN ('passed_away', 'lost', 'rehomed', 'returned_home')
  );

CREATE INDEX IF NOT EXISTS idx_pet_profile_lifecycle_status
  ON pet_profile(lifecycle_status)
  WHERE delete_date IS NULL;

CREATE OR REPLACE FUNCTION close_pet_profile(
    p_pet_id uuid,
    p_reason text,
    p_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_caller uuid := auth.uid();
    v_trimmed_note text := NULLIF(trim(COALESCE(p_note, '')), '');
BEGIN
    IF v_caller IS NULL THEN
        RETURN jsonb_build_object('status', 'error', 'message', '請先登入');
    END IF;

    IF p_reason IS NULL OR p_reason NOT IN (
        'passed_away', 'lost', 'rehomed', 'returned_home'
    ) THEN
        RETURN jsonb_build_object('status', 'error', 'message', '請選擇有效的關閉原因');
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pet_user_binding
        WHERE pet_id = p_pet_id
          AND user_id = v_caller
          AND role = 'PRIMARY'
          AND delete_date IS NULL
    ) THEN
        RETURN jsonb_build_object('status', 'error', 'message', '僅主要飼主可關閉寵物檔案');
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pet_profile
        WHERE id = p_pet_id
          AND delete_date IS NULL
          AND lifecycle_status = 'active'
    ) THEN
        RETURN jsonb_build_object('status', 'error', 'message', '此寵物已關閉或不存在');
    END IF;

    UPDATE pet_profile
    SET
        lifecycle_status = 'closed',
        closed_at = CURRENT_TIMESTAMP,
        closed_reason = p_reason,
        closed_reason_note = v_trimmed_note,
        closed_by = v_caller
    WHERE id = p_pet_id
      AND delete_date IS NULL;

    RETURN jsonb_build_object(
        'status', 'ok',
        'message', '已關閉寵物檔案；歷史紀錄仍可在「我的寵物」查看',
        'closed_reason', p_reason,
        'closed_at', CURRENT_TIMESTAMP
    );
END;
$$;

GRANT EXECUTE ON FUNCTION close_pet_profile(uuid, text, text) TO authenticated;

COMMIT;
