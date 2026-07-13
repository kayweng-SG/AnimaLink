-- Phase 8b：協同照顧邀請連結（7 天有效，註冊＋驗證後接受綁定）

BEGIN;

-- Supabase 預設將 pgcrypto 裝在 extensions schema
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

CREATE TABLE IF NOT EXISTS pet_caregiver_invite (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pet_id UUID NOT NULL REFERENCES pet_profile(id) ON DELETE CASCADE,
    invite_token VARCHAR(64) NOT NULL UNIQUE,
    invited_by UUID NOT NULL REFERENCES user_profile(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    accepted_at TIMESTAMPTZ,
    accepted_by UUID REFERENCES user_profile(id) ON DELETE SET NULL,
    create_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_pet_caregiver_invite_token
    ON pet_caregiver_invite(invite_token);
CREATE INDEX IF NOT EXISTS idx_pet_caregiver_invite_pet
    ON pet_caregiver_invite(pet_id);

ALTER TABLE pet_caregiver_invite ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION create_pet_caregiver_invite(p_pet_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_inviter uuid := auth.uid();
    v_token text := encode(extensions.gen_random_bytes(24), 'hex');
    v_expires timestamptz := CURRENT_TIMESTAMP + INTERVAL '7 days';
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
        RETURN jsonb_build_object('status', 'error', 'message', '僅主要飼主可產生邀請連結');
    END IF;

    INSERT INTO pet_caregiver_invite (pet_id, invite_token, invited_by, expires_at)
    VALUES (p_pet_id, v_token, v_inviter, v_expires);

    RETURN jsonb_build_object(
        'status', 'ok',
        'invite_token', v_token,
        'expires_at', v_expires
    );
END;
$$;

CREATE OR REPLACE FUNCTION get_caregiver_invite_preview(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_invite pet_caregiver_invite%ROWTYPE;
    v_pet_name text;
    v_inviter_email text;
BEGIN
    SELECT * INTO v_invite
    FROM pet_caregiver_invite
    WHERE invite_token = p_token;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'status', 'error',
            'code', 'not_found',
            'message', '邀請連結不存在，請向飼主索取新連結'
        );
    END IF;

    SELECT name INTO v_pet_name FROM pet_profile WHERE id = v_invite.pet_id;
    SELECT email INTO v_inviter_email FROM user_profile WHERE id = v_invite.invited_by;

    IF v_invite.accepted_at IS NOT NULL THEN
        RETURN jsonb_build_object(
            'status', 'error',
            'code', 'accepted',
            'message', '此邀請連結已被使用，請向飼主索取新連結',
            'pet_name', v_pet_name
        );
    END IF;

    IF v_invite.expires_at <= CURRENT_TIMESTAMP THEN
        RETURN jsonb_build_object(
            'status', 'error',
            'code', 'expired',
            'message', '邀請連結已過期，請向飼主索取新連結',
            'pet_name', v_pet_name
        );
    END IF;

    RETURN jsonb_build_object(
        'status', 'ok',
        'pet_id', v_invite.pet_id,
        'pet_name', COALESCE(v_pet_name, '毛孩'),
        'inviter_email', v_inviter_email,
        'expires_at', v_invite.expires_at
    );
END;
$$;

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

GRANT EXECUTE ON FUNCTION create_pet_caregiver_invite(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION get_caregiver_invite_preview(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION accept_pet_caregiver_invite(text) TO authenticated;

COMMIT;
