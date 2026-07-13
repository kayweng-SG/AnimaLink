-- P2 安全加固：分享 IP/存取者限流、邀請預覽防爆破、日誌清理

BEGIN;

ALTER TABLE share_access_log
    ADD COLUMN IF NOT EXISTS accessor_hash VARCHAR(64);

CREATE INDEX IF NOT EXISTS idx_share_access_log_accessor_time
    ON share_access_log(accessor_hash, accessed_at DESC)
    WHERE accessor_hash IS NOT NULL;

CREATE TABLE IF NOT EXISTS share_probe_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    accessor_hash VARCHAR(64) NOT NULL,
    share_token VARCHAR(64),
    success BOOLEAN NOT NULL DEFAULT FALSE,
    probed_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_share_probe_accessor_time
    ON share_probe_log(accessor_hash, probed_at DESC);

CREATE TABLE IF NOT EXISTS invite_preview_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    accessor_hash VARCHAR(64) NOT NULL,
    invite_token VARCHAR(64),
    probed_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_invite_preview_accessor_time
    ON invite_preview_log(accessor_hash, probed_at DESC);

CREATE OR REPLACE FUNCTION purge_old_rate_limit_logs()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
    DELETE FROM share_access_log
    WHERE accessed_at < CURRENT_TIMESTAMP - INTERVAL '7 days';

    DELETE FROM share_probe_log
    WHERE probed_at < CURRENT_TIMESTAMP - INTERVAL '7 days';

    DELETE FROM invite_preview_log
    WHERE probed_at < CURRENT_TIMESTAMP - INTERVAL '7 days';
$$;

CREATE OR REPLACE FUNCTION assert_share_accessor_limits(p_accessor_hash text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
    v_failures integer;
    v_hourly_probes integer;
    v_hourly_reads integer;
BEGIN
    IF p_accessor_hash IS NULL OR length(trim(p_accessor_hash)) < 32 THEN
        RETURN NULL;
    END IF;

    SELECT count(*) INTO v_failures
    FROM share_probe_log
    WHERE accessor_hash = p_accessor_hash
      AND success = FALSE
      AND probed_at > CURRENT_TIMESTAMP - INTERVAL '15 minutes';

    IF v_failures >= 25 THEN
        RETURN jsonb_build_object(
            'status', 'error',
            'message', '存取過於頻繁，請 15 分鐘後再試'
        );
    END IF;

    SELECT count(*) INTO v_hourly_probes
    FROM share_probe_log
    WHERE accessor_hash = p_accessor_hash
      AND probed_at > CURRENT_TIMESTAMP - INTERVAL '1 hour';

    IF v_hourly_probes >= 80 THEN
        RETURN jsonb_build_object(
            'status', 'error',
            'message', '分享連結查詢過於頻繁，請稍後再試'
        );
    END IF;

    SELECT count(*) INTO v_hourly_reads
    FROM share_access_log
    WHERE accessor_hash = p_accessor_hash
      AND accessed_at > CURRENT_TIMESTAMP - INTERVAL '1 hour';

    IF v_hourly_reads >= 60 THEN
        RETURN jsonb_build_object(
            'status', 'error',
            'message', '分享內容讀取過於頻繁，請稍後再試'
        );
    END IF;

    RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION get_share_snapshot(
    p_token TEXT,
    p_accessor_hash TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_link share_link%ROWTYPE;
    v_payload JSONB;
    v_recent_access integer;
    v_limit_error jsonb;
BEGIN
    IF p_token IS NULL OR length(trim(p_token)) < 16 THEN
        IF p_accessor_hash IS NOT NULL THEN
            INSERT INTO share_probe_log (accessor_hash, share_token, success)
            VALUES (p_accessor_hash, p_token, FALSE);
        END IF;
        RETURN jsonb_build_object(
            'status', 'error',
            'message', '分享連結格式無效'
        );
    END IF;

    v_limit_error := assert_share_accessor_limits(p_accessor_hash);
    IF v_limit_error IS NOT NULL THEN
        RETURN v_limit_error;
    END IF;

    SELECT count(*) INTO v_recent_access
    FROM share_access_log
    WHERE share_token = p_token
      AND accessed_at > CURRENT_TIMESTAMP - INTERVAL '1 hour';

    IF v_recent_access >= 30 THEN
        RETURN jsonb_build_object(
            'status', 'error',
            'message', '此分享連結存取過於頻繁，請稍後再試'
        );
    END IF;

    SELECT * INTO v_link
    FROM share_link
    WHERE share_token = p_token
      AND revoked_at IS NULL
      AND expires_at > CURRENT_TIMESTAMP;

    IF NOT FOUND THEN
        IF p_accessor_hash IS NOT NULL THEN
            INSERT INTO share_probe_log (accessor_hash, share_token, success)
            VALUES (p_accessor_hash, p_token, FALSE);
        END IF;
        RETURN jsonb_build_object(
            'status', 'error',
            'message', '分享連結已失效或不存在，請向飼主索取新連結'
        );
    END IF;

    SELECT s.payload INTO v_payload
    FROM share_snapshot s
    WHERE s.share_link_id = v_link.id;

    IF v_payload IS NULL THEN
        IF p_accessor_hash IS NOT NULL THEN
            INSERT INTO share_probe_log (accessor_hash, share_token, success)
            VALUES (p_accessor_hash, p_token, FALSE);
        END IF;
        RETURN jsonb_build_object(
            'status', 'error',
            'message', '分享內容不存在'
        );
    END IF;

    INSERT INTO share_access_log (share_token, accessor_hash)
    VALUES (p_token, p_accessor_hash);

    IF p_accessor_hash IS NOT NULL THEN
        INSERT INTO share_probe_log (accessor_hash, share_token, success)
        VALUES (p_accessor_hash, p_token, TRUE);
    END IF;

    RETURN jsonb_build_object(
        'status', 'ok',
        'expires_at', v_link.expires_at,
        'payload', v_payload
    );
END;
$$;

CREATE OR REPLACE FUNCTION get_caregiver_invite_preview(
    p_token text,
    p_accessor_hash text DEFAULT NULL
)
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
    v_recent integer;
BEGIN
    IF p_accessor_hash IS NOT NULL AND length(trim(p_accessor_hash)) >= 32 THEN
        SELECT count(*) INTO v_recent
        FROM invite_preview_log
        WHERE accessor_hash = p_accessor_hash
          AND probed_at > CURRENT_TIMESTAMP - INTERVAL '1 hour';

        IF v_recent >= 40 THEN
            RETURN jsonb_build_object(
                'status', 'error',
                'code', 'rate_limited',
                'message', '邀請連結查詢過於頻繁，請稍後再試'
            );
        END IF;

        INSERT INTO invite_preview_log (accessor_hash, invite_token)
        VALUES (p_accessor_hash, p_token);
    END IF;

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
        'pet_name', COALESCE(v_pet_name, '毛孩'),
        'inviter_email', mask_inviter_email(v_inviter_email),
        'expires_at', v_invite.expires_at
    );
END;
$$;

GRANT EXECUTE ON FUNCTION purge_old_rate_limit_logs() TO authenticated;
GRANT EXECUTE ON FUNCTION get_share_snapshot(TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION get_caregiver_invite_preview(text, text) TO anon, authenticated;

COMMIT;
