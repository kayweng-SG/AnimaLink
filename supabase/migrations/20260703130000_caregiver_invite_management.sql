-- Phase 8c：協同照顧邀請列表與撤銷

BEGIN;

CREATE OR REPLACE FUNCTION list_pet_caregiver_invites(p_pet_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user uuid := auth.uid();
    v_rows jsonb;
BEGIN
    IF v_user IS NULL THEN
        RETURN jsonb_build_object('status', 'error', 'message', '請先登入');
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pet_user_binding
        WHERE pet_id = p_pet_id
          AND user_id = v_user
          AND role = 'PRIMARY'
          AND delete_date IS NULL
    ) THEN
        RETURN jsonb_build_object('status', 'error', 'message', '僅主要飼主可查看邀請');
    END IF;

    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'id', i.id,
                'invite_token', i.invite_token,
                'expires_at', i.expires_at,
                'create_date', i.create_date,
                'is_expired', (i.expires_at <= CURRENT_TIMESTAMP)
            )
            ORDER BY i.create_date DESC
        ),
        '[]'::jsonb
    )
    INTO v_rows
    FROM pet_caregiver_invite i
    WHERE i.pet_id = p_pet_id
      AND i.accepted_at IS NULL;

    RETURN jsonb_build_object('status', 'ok', 'invites', v_rows);
END;
$$;

CREATE OR REPLACE FUNCTION revoke_pet_caregiver_invite(p_invite_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user uuid := auth.uid();
    v_invite pet_caregiver_invite%ROWTYPE;
BEGIN
    IF v_user IS NULL THEN
        RETURN jsonb_build_object('status', 'error', 'message', '請先登入');
    END IF;

    SELECT * INTO v_invite
    FROM pet_caregiver_invite
    WHERE id = p_invite_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('status', 'error', 'message', '邀請不存在');
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pet_user_binding
        WHERE pet_id = v_invite.pet_id
          AND user_id = v_user
          AND role = 'PRIMARY'
          AND delete_date IS NULL
    ) THEN
        RETURN jsonb_build_object('status', 'error', 'message', '僅主要飼主可撤銷邀請');
    END IF;

    IF v_invite.accepted_at IS NOT NULL THEN
        RETURN jsonb_build_object('status', 'error', 'message', '此邀請已被接受，無法撤銷');
    END IF;

    DELETE FROM pet_caregiver_invite WHERE id = p_invite_id;

    RETURN jsonb_build_object('status', 'ok', 'message', '已撤銷邀請連結');
END;
$$;

GRANT EXECUTE ON FUNCTION list_pet_caregiver_invites(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION revoke_pet_caregiver_invite(uuid) TO authenticated;

COMMIT;
