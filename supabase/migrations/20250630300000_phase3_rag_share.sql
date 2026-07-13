-- AnimaLink Phase 3: 48h JSON share + dual-track RAG + feedback
-- Idempotent migration

BEGIN;

-- ---------------------------------------------------------------------------
-- 48h limited share (JSON snapshot MVP — ADR decision 4A)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS share_link (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pet_id UUID NOT NULL REFERENCES pet_profile(id) ON DELETE CASCADE,
    share_token VARCHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    scope JSONB NOT NULL DEFAULT '{}',
    created_by UUID NOT NULL REFERENCES user_profile(id) ON DELETE CASCADE,
    create_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    revoked_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_share_link_pet_id ON share_link(pet_id);
CREATE INDEX IF NOT EXISTS idx_share_link_token ON share_link(share_token);
CREATE INDEX IF NOT EXISTS idx_share_link_expires ON share_link(expires_at);

CREATE TABLE IF NOT EXISTS share_snapshot (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    share_link_id UUID NOT NULL REFERENCES share_link(id) ON DELETE CASCADE,
    payload JSONB NOT NULL,
    generated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (share_link_id)
);

-- Public read via token (no auth session required)
CREATE OR REPLACE FUNCTION get_share_snapshot(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_link share_link%ROWTYPE;
    v_payload JSONB;
BEGIN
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

    RETURN jsonb_build_object(
        'status', 'ok',
        'expires_at', v_link.expires_at,
        'payload', v_payload
    );
END;
$$;

GRANT EXECUTE ON FUNCTION get_share_snapshot(TEXT) TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- Dual-track RAG conversations
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS rag_conversation (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pet_id UUID NOT NULL REFERENCES pet_profile(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES user_profile(id) ON DELETE CASCADE,
    title VARCHAR(120),
    create_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    delete_date TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_rag_conversation_pet_user
    ON rag_conversation(pet_id, user_id);

CREATE TABLE IF NOT EXISTS rag_message (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES rag_conversation(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
    content TEXT NOT NULL,
    citations JSONB NOT NULL DEFAULT '[]',
    locale VARCHAR(10) NOT NULL DEFAULT 'zh-TW',
    create_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_rag_message_conversation
    ON rag_message(conversation_id, create_date);

CREATE TABLE IF NOT EXISTS rag_feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id UUID NOT NULL REFERENCES rag_message(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES user_profile(id) ON DELETE CASCADE,
    rating VARCHAR(10) NOT NULL CHECK (rating IN ('up', 'down')),
    correction_note TEXT,
    create_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (message_id, user_id)
);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

ALTER TABLE share_link ENABLE ROW LEVEL SECURITY;
ALTER TABLE share_snapshot ENABLE ROW LEVEL SECURITY;
ALTER TABLE rag_conversation ENABLE ROW LEVEL SECURITY;
ALTER TABLE rag_message ENABLE ROW LEVEL SECURITY;
ALTER TABLE rag_feedback ENABLE ROW LEVEL SECURITY;

-- share_link: bound users manage their pet shares
DO $$ BEGIN
    CREATE POLICY share_link_all_bound ON share_link
        FOR ALL USING (
            EXISTS (
                SELECT 1 FROM pet_user_binding b
                WHERE b.pet_id = share_link.pet_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        )
        WITH CHECK (
            created_by = auth.uid()
            AND EXISTS (
                SELECT 1 FROM pet_user_binding b
                WHERE b.pet_id = share_link.pet_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- share_snapshot: readable by link owner; insert with bound pet
DO $$ BEGIN
    CREATE POLICY share_snapshot_select_bound ON share_snapshot
        FOR SELECT USING (
            EXISTS (
                SELECT 1 FROM share_link l
                JOIN pet_user_binding b ON b.pet_id = l.pet_id
                WHERE l.id = share_snapshot.share_link_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE POLICY share_snapshot_insert_bound ON share_snapshot
        FOR INSERT WITH CHECK (
            EXISTS (
                SELECT 1 FROM share_link l
                JOIN pet_user_binding b ON b.pet_id = l.pet_id
                WHERE l.id = share_snapshot.share_link_id
                  AND l.created_by = auth.uid()
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- rag_conversation
DO $$ BEGIN
    CREATE POLICY rag_conversation_all_owner ON rag_conversation
        FOR ALL USING (
            user_id = auth.uid()
            AND EXISTS (
                SELECT 1 FROM pet_user_binding b
                WHERE b.pet_id = rag_conversation.pet_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        )
        WITH CHECK (
            user_id = auth.uid()
            AND EXISTS (
                SELECT 1 FROM pet_user_binding b
                WHERE b.pet_id = rag_conversation.pet_id
                  AND b.user_id = auth.uid()
                  AND b.delete_date IS NULL
            )
        );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- rag_message
DO $$ BEGIN
    CREATE POLICY rag_message_all_owner ON rag_message
        FOR ALL USING (
            EXISTS (
                SELECT 1 FROM rag_conversation c
                WHERE c.id = rag_message.conversation_id
                  AND c.user_id = auth.uid()
                  AND c.delete_date IS NULL
            )
        )
        WITH CHECK (
            EXISTS (
                SELECT 1 FROM rag_conversation c
                WHERE c.id = rag_message.conversation_id
                  AND c.user_id = auth.uid()
                  AND c.delete_date IS NULL
            )
        );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- rag_feedback
DO $$ BEGIN
    CREATE POLICY rag_feedback_all_owner ON rag_feedback
        FOR ALL USING (user_id = auth.uid())
        WITH CHECK (user_id = auth.uid());
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

COMMIT;
