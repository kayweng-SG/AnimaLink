-- 一方數據：行為事件落庫 + RAG 讚踩回寫語料切塊權重
-- Idempotent

BEGIN;

-- ---------------------------------------------------------------------------
-- analytics_event：既有 trackEvent 漏斗落庫（不存對話全文，全文在 rag_message）
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS analytics_event (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    pet_id UUID,
    event_name VARCHAR(80) NOT NULL,
    payload JSONB NOT NULL DEFAULT '{}'::JSONB,
    create_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_analytics_event_user_date
    ON analytics_event (user_id, create_date DESC);

CREATE INDEX IF NOT EXISTS idx_analytics_event_name_date
    ON analytics_event (event_name, create_date DESC);

ALTER TABLE analytics_event ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS analytics_event_insert_own ON analytics_event;
CREATE POLICY analytics_event_insert_own ON analytics_event
    FOR INSERT
    TO authenticated
    WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS analytics_event_select_own ON analytics_event;
CREATE POLICY analytics_event_select_own ON analytics_event
    FOR SELECT
    TO authenticated
    USING (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- rag_feedback：記下被評的語料切塊，供檢索加權（不覆寫打卡／量表）
-- ---------------------------------------------------------------------------

ALTER TABLE rag_feedback
    ADD COLUMN IF NOT EXISTS citation_chunk_ids TEXT[] NOT NULL DEFAULT '{}';

CREATE INDEX IF NOT EXISTS idx_rag_feedback_chunk_ids
    ON rag_feedback USING GIN (citation_chunk_ids);

CREATE OR REPLACE FUNCTION get_rag_chunk_feedback_stats(p_user_id UUID)
RETURNS TABLE (
    chunk_id TEXT,
    user_up BIGINT,
    user_down BIGINT,
    global_up BIGINT,
    global_down BIGINT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    WITH exploded AS (
        SELECT
            f.user_id,
            f.rating,
            unnest(f.citation_chunk_ids) AS chunk_id
        FROM rag_feedback AS f
        WHERE cardinality(f.citation_chunk_ids) > 0
    )
    SELECT
        e.chunk_id,
        COUNT(*) FILTER (WHERE e.user_id = p_user_id AND e.rating = 'up')::BIGINT,
        COUNT(*) FILTER (WHERE e.user_id = p_user_id AND e.rating = 'down')::BIGINT,
        COUNT(*) FILTER (WHERE e.rating = 'up')::BIGINT,
        COUNT(*) FILTER (WHERE e.rating = 'down')::BIGINT
    FROM exploded AS e
    GROUP BY e.chunk_id;
$$;

REVOKE ALL ON FUNCTION get_rag_chunk_feedback_stats(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_rag_chunk_feedback_stats(UUID)
    TO authenticated, service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;
