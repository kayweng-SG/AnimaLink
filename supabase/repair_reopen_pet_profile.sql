-- 修復：新增 reopen_pet_profile RPC（若 migration 尚未套用）
-- 在 Supabase SQL Editor 整段執行一次即可。

CREATE OR REPLACE FUNCTION reopen_pet_profile(p_pet_id uuid)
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

    IF NOT EXISTS (
        SELECT 1 FROM pet_user_binding
        WHERE pet_id = p_pet_id
          AND user_id = v_caller
          AND role = 'PRIMARY'
          AND delete_date IS NULL
    ) THEN
        RETURN jsonb_build_object('status', 'error', 'message', '僅主要飼主可重新開啟寵物檔案');
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pet_profile
        WHERE id = p_pet_id
          AND delete_date IS NULL
          AND lifecycle_status = 'closed'
    ) THEN
        RETURN jsonb_build_object('status', 'error', 'message', '此寵物未關閉或不存在');
    END IF;

    UPDATE pet_profile
    SET
        lifecycle_status = 'active',
        closed_at = NULL,
        closed_reason = NULL,
        closed_reason_note = NULL,
        closed_by = NULL
    WHERE id = p_pet_id
      AND delete_date IS NULL;

    RETURN jsonb_build_object(
        'status', 'ok',
        'message', '已重新開啟寵物檔案，可再次於首頁使用'
    );
END;
$$;

GRANT EXECUTE ON FUNCTION reopen_pet_profile(uuid) TO authenticated;

NOTIFY pgrst, 'reload schema';
