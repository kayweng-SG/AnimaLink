-- Co-parenting：同寵物飼主可互看照顧者列表；PRIMARY 可邀請／移除 MEMBER

BEGIN;

-- 避免 RLS 自我參照遞迴（直接 SELECT pet_user_binding 會觸發 infinite recursion）
CREATE OR REPLACE FUNCTION user_has_pet_binding(p_pet_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM pet_user_binding
        WHERE pet_id = p_pet_id
          AND user_id = auth.uid()
          AND delete_date IS NULL
    );
$$;

DROP POLICY IF EXISTS pet_user_binding_select_own ON pet_user_binding;
DROP POLICY IF EXISTS pet_user_binding_select_same_pet ON pet_user_binding;

CREATE POLICY pet_user_binding_select_same_pet ON pet_user_binding
    FOR SELECT USING (
        delete_date IS NULL
        AND user_has_pet_binding(pet_id)
    );

CREATE OR REPLACE FUNCTION list_pet_caregivers(p_pet_id uuid)
RETURNS TABLE (
    binding_id uuid,
    user_id uuid,
    email text,
    role text,
    create_date timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT b.id, b.user_id, u.email, b.role, b.create_date
    FROM pet_user_binding b
    JOIN user_profile u ON u.id = b.user_id
    WHERE b.pet_id = p_pet_id
      AND b.delete_date IS NULL
      AND user_has_pet_binding(p_pet_id);
$$;

CREATE OR REPLACE FUNCTION invite_pet_caregiver(p_pet_id uuid, p_email text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_inviter uuid := auth.uid();
    v_invitee uuid;
    v_normalized_email text := lower(trim(p_email));
BEGIN
    IF v_inviter IS NULL THEN
        RETURN jsonb_build_object('status', 'error', 'message', '請先登入');
    END IF;

    IF v_normalized_email = '' THEN
        RETURN jsonb_build_object('status', 'error', 'message', '請輸入飼主 email');
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pet_user_binding
        WHERE pet_id = p_pet_id
          AND user_id = v_inviter
          AND role = 'PRIMARY'
          AND delete_date IS NULL
    ) THEN
        RETURN jsonb_build_object('status', 'error', 'message', '僅主要飼主可邀請協同照顧者');
    END IF;

    SELECT id INTO v_invitee
    FROM user_profile
    WHERE lower(email) = v_normalized_email
      AND delete_date IS NULL
    LIMIT 1;

    IF v_invitee IS NULL THEN
        RETURN jsonb_build_object('status', 'error', 'message', '找不到此 email 的帳號，請對方先註冊 AnimaLink');
    END IF;

    IF v_invitee = v_inviter THEN
        RETURN jsonb_build_object('status', 'error', 'message', '無法邀請自己');
    END IF;

    INSERT INTO pet_user_binding (pet_id, user_id, role)
    VALUES (p_pet_id, v_invitee, 'MEMBER')
    ON CONFLICT (pet_id, user_id) DO UPDATE
        SET delete_date = NULL, role = 'MEMBER';

    RETURN jsonb_build_object(
        'status', 'ok',
        'message', '已邀請協同照顧者',
        'user_id', v_invitee
    );
END;
$$;

CREATE OR REPLACE FUNCTION remove_pet_caregiver(p_pet_id uuid, p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_inviter uuid := auth.uid();
    v_target_role text;
BEGIN
    IF v_inviter IS NULL THEN
        RETURN jsonb_build_object('status', 'error', 'message', '請先登入');
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pet_user_binding
        WHERE pet_id = p_pet_id
          AND user_id = v_inviter
          AND role = 'PRIMARY'
          AND delete_date IS NULL
    ) THEN
        RETURN jsonb_build_object('status', 'error', 'message', '僅主要飼主可移除協同照顧者');
    END IF;

    SELECT role INTO v_target_role
    FROM pet_user_binding
    WHERE pet_id = p_pet_id
      AND user_id = p_user_id
      AND delete_date IS NULL;

    IF v_target_role IS NULL THEN
        RETURN jsonb_build_object('status', 'error', 'message', '找不到此照顧者');
    END IF;

    IF v_target_role = 'PRIMARY' THEN
        RETURN jsonb_build_object('status', 'error', 'message', '無法移除主要飼主');
    END IF;

    UPDATE pet_user_binding
    SET delete_date = CURRENT_TIMESTAMP
    WHERE pet_id = p_pet_id
      AND user_id = p_user_id
      AND delete_date IS NULL;

    RETURN jsonb_build_object('status', 'ok', 'message', '已移除協同照顧者');
END;
$$;

GRANT EXECUTE ON FUNCTION list_pet_caregivers(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION invite_pet_caregiver(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION remove_pet_caregiver(uuid, uuid) TO authenticated;

COMMIT;
