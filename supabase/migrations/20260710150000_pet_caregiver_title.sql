-- 每位照顧者對單一寵物可設定稱謂（如：媽媽、姊姊），顯示為「{寵物名}的{稱謂}」

BEGIN;

ALTER TABLE pet_user_binding
    ADD COLUMN IF NOT EXISTS caregiver_title VARCHAR(20);

DROP FUNCTION IF EXISTS list_pet_caregivers(uuid);

CREATE FUNCTION list_pet_caregivers(p_pet_id uuid)
RETURNS TABLE (
    binding_id uuid,
    user_id uuid,
    email text,
    role text,
    create_date timestamptz,
    caregiver_title text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT b.id, b.user_id, u.email, b.role, b.create_date, b.caregiver_title
    FROM pet_user_binding b
    JOIN user_profile u ON u.id = b.user_id
    WHERE b.pet_id = p_pet_id
      AND b.delete_date IS NULL
      AND user_has_pet_binding(p_pet_id);
$$;

GRANT EXECUTE ON FUNCTION list_pet_caregivers(uuid) TO authenticated;

COMMIT;

-- 通知 PostgREST 重新載入 schema（避免 API 仍找不到新欄位）
NOTIFY pgrst, 'reload schema';
