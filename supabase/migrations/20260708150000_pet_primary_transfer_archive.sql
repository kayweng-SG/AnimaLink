-- 寵物管理補強：PRIMARY 轉移、僅剩自己時可歸檔寵物

BEGIN;

CREATE OR REPLACE FUNCTION transfer_pet_primary(
    p_pet_id uuid,
    p_new_primary_user_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_caller uuid := auth.uid();
BEGIN
    IF v_caller IS NULL THEN
        RETURN jsonb_build_object('status', 'error', 'message', '請先登入');
    END IF;

    IF p_new_primary_user_id IS NULL OR p_new_primary_user_id = v_caller THEN
        RETURN jsonb_build_object('status', 'error', 'message', '請選擇其他協同照顧者作為新的主要飼主');
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pet_user_binding
        WHERE pet_id = p_pet_id
          AND user_id = v_caller
          AND role = 'PRIMARY'
          AND delete_date IS NULL
    ) THEN
        RETURN jsonb_build_object('status', 'error', 'message', '僅主要飼主可轉移主要管理權');
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pet_user_binding
        WHERE pet_id = p_pet_id
          AND user_id = p_new_primary_user_id
          AND role = 'MEMBER'
          AND delete_date IS NULL
    ) THEN
        RETURN jsonb_build_object('status', 'error', 'message', '新主要飼主必須是目前有效的協同照顧者');
    END IF;

    UPDATE pet_user_binding
    SET role = 'MEMBER'
    WHERE pet_id = p_pet_id
      AND user_id = v_caller
      AND delete_date IS NULL;

    UPDATE pet_user_binding
    SET role = 'PRIMARY'
    WHERE pet_id = p_pet_id
      AND user_id = p_new_primary_user_id
      AND delete_date IS NULL;

    UPDATE pet_profile
    SET user_id = p_new_primary_user_id
    WHERE id = p_pet_id
      AND delete_date IS NULL;

    RETURN jsonb_build_object(
        'status', 'ok',
        'message', '已將主要飼主權轉移給對方',
        'new_primary_user_id', p_new_primary_user_id
    );
END;
$$;

CREATE OR REPLACE FUNCTION archive_pet_profile(p_pet_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_caller uuid := auth.uid();
    v_other_count integer;
BEGIN
    IF v_caller IS NULL THEN
        RETURN jsonb_build_object('status', 'error', 'message', '請先登入');
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pet_user_binding
        WHERE pet_id = p_pet_id
          AND user_id = v_caller
          AND role = 'PRIMARY'
          AND delete_date IS NULL
    ) THEN
        RETURN jsonb_build_object('status', 'error', 'message', '僅主要飼主可歸檔寵物');
    END IF;

    SELECT COUNT(*) INTO v_other_count
    FROM pet_user_binding
    WHERE pet_id = p_pet_id
      AND user_id <> v_caller
      AND delete_date IS NULL;

    IF v_other_count > 0 THEN
        RETURN jsonb_build_object(
            'status', 'error',
            'message', '仍有協同照顧者。請先轉移主要飼主或移除協同照顧者後再歸檔'
        );
    END IF;

    UPDATE pet_user_binding
    SET delete_date = CURRENT_TIMESTAMP
    WHERE pet_id = p_pet_id
      AND delete_date IS NULL;

    UPDATE pet_profile
    SET delete_date = CURRENT_TIMESTAMP
    WHERE id = p_pet_id
      AND delete_date IS NULL;

    RETURN jsonb_build_object(
        'status', 'ok',
        'message', '已歸檔寵物；歷史紀錄保留於系統，但不再出現在您的列表'
    );
END;
$$;

GRANT EXECUTE ON FUNCTION transfer_pet_primary(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION archive_pet_profile(uuid) TO authenticated;

COMMIT;
