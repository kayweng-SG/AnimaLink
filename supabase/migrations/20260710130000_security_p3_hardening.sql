-- P3 安全補強：協同照顧 RPC 信箱驗證、限流日誌維護

BEGIN;

CREATE OR REPLACE FUNCTION accept_pet_caregiver_invite(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user uuid := auth.uid();
    v_invite pet_caregiver_invite%ROWTYPE;
    v_pet_name text;
    v_existing_role text;
BEGIN
    IF v_user IS NULL THEN
        RETURN jsonb_build_object('status', 'error', 'message', '請先登入並完成信箱驗證');
    END IF;

    IF NOT auth_email_is_verified() THEN
        RETURN jsonb_build_object('status', 'error', 'message', '請先完成電子郵件驗證後再加入協同照顧');
    END IF;

    SELECT * INTO v_invite
    FROM pet_caregiver_invite
    WHERE invite_token = p_token
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('status', 'error', 'message', '邀請連結不存在');
    END IF;

    IF v_invite.accepted_at IS NOT NULL THEN
        IF v_invite.accepted_by = v_user THEN
            SELECT name INTO v_pet_name FROM pet_profile WHERE id = v_invite.pet_id;
            RETURN jsonb_build_object(
                'status', 'ok',
                'message', '您已加入協同照顧',
                'pet_id', v_invite.pet_id,
                'pet_name', COALESCE(v_pet_name, '毛孩')
            );
        END IF;
        RETURN jsonb_build_object('status', 'error', 'message', '此邀請連結已被使用');
    END IF;

    IF v_invite.expires_at <= CURRENT_TIMESTAMP THEN
        RETURN jsonb_build_object('status', 'error', 'message', '邀請連結已過期');
    END IF;

    IF v_invite.invited_by = v_user THEN
        RETURN jsonb_build_object('status', 'error', 'message', '無法接受自己發出的邀請');
    END IF;

    SELECT name INTO v_pet_name FROM pet_profile WHERE id = v_invite.pet_id;

    SELECT role INTO v_existing_role
    FROM pet_user_binding
    WHERE pet_id = v_invite.pet_id
      AND user_id = v_user
      AND delete_date IS NULL;

    IF v_existing_role IS NULL THEN
        INSERT INTO pet_user_binding (pet_id, user_id, role)
        VALUES (v_invite.pet_id, v_user, 'MEMBER');
    ELSIF v_existing_role = 'PRIMARY' THEN
        RETURN jsonb_build_object('status', 'error', 'message', '您已是此寵物的主要飼主');
    END IF;

    UPDATE pet_caregiver_invite
    SET accepted_at = CURRENT_TIMESTAMP,
        accepted_by = v_user
    WHERE id = v_invite.id;

    RETURN jsonb_build_object(
        'status', 'ok',
        'message', '已成功加入協同照顧',
        'pet_id', v_invite.pet_id,
        'pet_name', COALESCE(v_pet_name, '毛孩')
    );
END;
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

    IF NOT auth_email_is_verified() THEN
        RETURN jsonb_build_object('status', 'error', 'message', '請先完成電子郵件驗證後再邀請協同照顧者');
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

COMMENT ON FUNCTION purge_old_rate_limit_logs() IS
    '建議以 pg_cron 每日執行：SELECT purge_old_rate_limit_logs();';

COMMIT;
