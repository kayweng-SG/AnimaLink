-- P1 安全加固：邀請預覽遮罩、分享限流、預警 RPC 驗證、信箱驗證閘門

BEGIN;

-- ---------------------------------------------------------------------------
-- 信箱驗證（伺服器端，供 RLS / RPC 使用）
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION auth_email_is_verified()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT COALESCE(
        (
            SELECT email_confirmed_at IS NOT NULL
            FROM auth.users
            WHERE id = auth.uid()
        ),
        false
    );
$$;

-- ---------------------------------------------------------------------------
-- 邀請預覽：遮罩 email、移除 pet_id 明文
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION mask_inviter_email(p_email text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
    SELECT CASE
        WHEN p_email IS NULL OR position('@' IN p_email) = 0 THEN p_email
        WHEN length(split_part(p_email, '@', 1)) <= 1 THEN p_email
        WHEN length(split_part(p_email, '@', 1)) = 2 THEN
            left(split_part(p_email, '@', 1), 1) || '*@' || split_part(p_email, '@', 2)
        ELSE
            left(split_part(p_email, '@', 1), 2) || '***@' || split_part(p_email, '@', 2)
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
        'pet_name', COALESCE(v_pet_name, '毛孩'),
        'inviter_email', mask_inviter_email(v_inviter_email),
        'expires_at', v_invite.expires_at
    );
END;
$$;

-- ---------------------------------------------------------------------------
-- 分享連結：存取日誌 + 讀取限流 + 建立限流 + 信箱驗證
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS share_access_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    share_token VARCHAR(64) NOT NULL,
    accessed_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_share_access_log_token_time
    ON share_access_log(share_token, accessed_at DESC);

CREATE OR REPLACE FUNCTION enforce_share_link_create_limit()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    IF NOT auth_email_is_verified() THEN
        RAISE EXCEPTION '請先完成電子郵件驗證後再建立分享連結'
            USING ERRCODE = 'P0001';
    END IF;

    IF (
        SELECT count(*)
        FROM share_link
        WHERE created_by = NEW.created_by
          AND create_date > CURRENT_TIMESTAMP - INTERVAL '24 hours'
          AND revoked_at IS NULL
    ) >= 20 THEN
        RAISE EXCEPTION '分享連結建立過於頻繁，請 24 小時後再試'
            USING ERRCODE = 'P0001';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_share_link_create_limit ON share_link;
CREATE TRIGGER trg_share_link_create_limit
    BEFORE INSERT ON share_link
    FOR EACH ROW
    EXECUTE FUNCTION enforce_share_link_create_limit();

CREATE OR REPLACE FUNCTION get_share_snapshot(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_link share_link%ROWTYPE;
    v_payload JSONB;
    v_recent_access integer;
BEGIN
    IF p_token IS NULL OR length(trim(p_token)) < 16 THEN
        RETURN jsonb_build_object(
            'status', 'error',
            'message', '分享連結格式無效'
        );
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
        RETURN jsonb_build_object(
            'status', 'error',
            'message', '分享連結已失效或不存在，請向飼主索取新連結'
        );
    END IF;

    SELECT s.payload INTO v_payload
    FROM share_snapshot s
    WHERE s.share_link_id = v_link.id;

    IF v_payload IS NULL THEN
        RETURN jsonb_build_object(
            'status', 'error',
            'message', '分享內容不存在'
        );
    END IF;

    INSERT INTO share_access_log (share_token) VALUES (p_token);

    RETURN jsonb_build_object(
        'status', 'ok',
        'expires_at', v_link.expires_at,
        'payload', v_payload
    );
END;
$$;

-- ---------------------------------------------------------------------------
-- 動態預警：僅允許經伺服器驗證的 RPC 寫入
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION compute_pet_life_stage(p_birth_date date)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
    SELECT CASE
        WHEN p_birth_date IS NULL THEN 'ADULT'
        WHEN age(CURRENT_DATE, p_birth_date) < INTERVAL '12 months' THEN 'PUPPY'
        WHEN age(CURRENT_DATE, p_birth_date) >= INTERVAL '7 years' THEN 'SENIOR'
        ELSE 'ADULT'
    END;
$$;

CREATE OR REPLACE FUNCTION insert_validated_alert_event(
    p_pet_id uuid,
    p_metric_key text,
    p_current_value numeric
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user uuid := auth.uid();
    v_birth_date date;
    v_life_stage text;
    v_baseline pet_metric_baseline%ROWTYPE;
    v_threshold numeric;
    v_delta numeric;
    v_severity text;
    v_config_id uuid;
    v_knowledge knowledge_document%ROWTYPE;
    v_topic text;
BEGIN
    IF v_user IS NULL THEN
        RETURN jsonb_build_object('status', 'error', 'message', '請先登入');
    END IF;

    IF NOT auth_email_is_verified() THEN
        RETURN jsonb_build_object('status', 'error', 'message', '請先完成電子郵件驗證');
    END IF;

    IF NOT user_has_pet_binding(p_pet_id) THEN
        RETURN jsonb_build_object('status', 'error', 'message', '無此寵物存取權限');
    END IF;

    IF p_metric_key NOT IN ('activity_level', 'emotion_level') THEN
        RETURN jsonb_build_object('status', 'skipped', 'reason', 'invalid_metric');
    END IF;

    IF p_current_value IS NULL OR p_current_value < 0 THEN
        RETURN jsonb_build_object('status', 'skipped', 'reason', 'invalid_current');
    END IF;

    SELECT birth_date INTO v_birth_date
    FROM pet_profile
    WHERE id = p_pet_id;

    v_life_stage := compute_pet_life_stage(v_birth_date);

    SELECT * INTO v_baseline
    FROM pet_metric_baseline
    WHERE pet_id = p_pet_id
      AND metric_key = p_metric_key
    ORDER BY window_days DESC
    LIMIT 1;

    IF NOT FOUND OR v_baseline.sample_count < 3 OR v_baseline.baseline_mean <= 0 THEN
        RETURN jsonb_build_object('status', 'skipped', 'reason', 'insufficient_baseline');
    END IF;

    SELECT id, drop_percent_threshold INTO v_config_id, v_threshold
    FROM alert_threshold_config
    WHERE metric_key = p_metric_key
      AND life_stage = v_life_stage
      AND is_active = TRUE
    LIMIT 1;

    IF v_threshold IS NULL THEN
        v_threshold := CASE
            WHEN p_metric_key = 'activity_level' AND v_life_stage = 'PUPPY' THEN 35
            WHEN p_metric_key = 'activity_level' AND v_life_stage = 'SENIOR' THEN 15
            WHEN p_metric_key = 'activity_level' THEN 25
            WHEN p_metric_key = 'emotion_level' AND v_life_stage = 'PUPPY' THEN 30
            WHEN p_metric_key = 'emotion_level' AND v_life_stage = 'SENIOR' THEN 20
            ELSE 25
        END;
    END IF;

    v_delta := round(
        ((v_baseline.baseline_mean - p_current_value) / v_baseline.baseline_mean) * 1000
    ) / 10;

    IF v_delta < v_threshold THEN
        RETURN jsonb_build_object('status', 'skipped', 'reason', 'below_threshold');
    END IF;

    IF EXISTS (
        SELECT 1 FROM alert_event
        WHERE pet_id = p_pet_id
          AND metric_key = p_metric_key
          AND status = 'open'
          AND triggered_at >= date_trunc('day', CURRENT_TIMESTAMP)
    ) THEN
        RETURN jsonb_build_object('status', 'skipped', 'reason', 'duplicate_today');
    END IF;

    v_severity := CASE WHEN v_delta >= v_threshold + 10 THEN 'critical' ELSE 'warning' END;
    v_topic := CASE
        WHEN p_metric_key = 'activity_level' THEN 'activity_drop'
        ELSE 'emotion_drop'
    END;

    SELECT * INTO v_knowledge
    FROM knowledge_document
    WHERE topic = v_topic
      AND locale = 'zh-TW'
    LIMIT 1;

    INSERT INTO alert_event (
        pet_id,
        metric_key,
        severity,
        baseline_value,
        current_value,
        delta_percent,
        threshold_config_id,
        knowledge_article_id,
        guidance_title,
        guidance_body,
        status
    ) VALUES (
        p_pet_id,
        p_metric_key,
        v_severity,
        v_baseline.baseline_mean,
        p_current_value,
        v_delta,
        v_config_id,
        v_knowledge.id,
        COALESCE(v_knowledge.title, '行為異常提醒'),
        COALESCE(
            v_knowledge.body,
            '指標低於個人基準，建議持續觀察並必要時諮詢獸醫。'
        ),
        'open'
    );

    RETURN jsonb_build_object('status', 'inserted', 'severity', v_severity);
END;
$$;

DROP POLICY IF EXISTS alert_event_insert_bound ON alert_event;

GRANT EXECUTE ON FUNCTION insert_validated_alert_event(uuid, text, numeric) TO authenticated;

-- ---------------------------------------------------------------------------
-- RAG 對話：須完成信箱驗證
-- ---------------------------------------------------------------------------

DROP POLICY IF EXISTS rag_conversation_all_owner ON rag_conversation;

CREATE POLICY rag_conversation_all_owner ON rag_conversation
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM pet_user_binding b
            WHERE b.pet_id = rag_conversation.pet_id
              AND b.user_id = auth.uid()
              AND b.delete_date IS NULL
        )
    )
    WITH CHECK (
        user_id = auth.uid()
        AND auth_email_is_verified()
        AND EXISTS (
            SELECT 1 FROM pet_user_binding b
            WHERE b.pet_id = rag_conversation.pet_id
              AND b.user_id = auth.uid()
              AND b.delete_date IS NULL
        )
    );

-- ---------------------------------------------------------------------------
-- 協同照顧邀請：須完成信箱驗證
-- ---------------------------------------------------------------------------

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

    IF NOT auth_email_is_verified() THEN
        RETURN jsonb_build_object('status', 'error', 'message', '請先完成電子郵件驗證後再邀請協同照顧者');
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

COMMIT;
