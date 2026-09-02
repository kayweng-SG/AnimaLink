-- AnimaLink: Anima-RAG-Lab 語料落地（pgvector 向量檢索）
-- 取代 knowledge_document 的關鍵字比對，改為 top-k 語意檢索。
-- Embedding: OpenAI text-embedding-3-small，dimensions=384（cosine）。
-- 語料由 Lab 離線管線產出後以 service_role 灌入；本檔只建結構與存取邊界。
-- Idempotent migration

BEGIN;

CREATE EXTENSION IF NOT EXISTS vector;

-- ---------------------------------------------------------------------------
-- 知識切塊（模組 A 急症 / B 行為 / C 育養）
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS knowledge_chunks (
    id TEXT PRIMARY KEY,
    content TEXT NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
    embedding VECTOR(384) NOT NULL,
    module TEXT NOT NULL CHECK (module IN ('A', 'B', 'C')),
    source TEXT,
    create_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    update_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE knowledge_chunks IS
    'Anima-RAG-Lab 合併語料：Merck 急症 A + 行為 B + 育養 C';

CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_module
    ON knowledge_chunks(module);

CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_source
    ON knowledge_chunks(source);

CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_embedding_hnsw
    ON knowledge_chunks
    USING hnsw (embedding vector_cosine_ops);

-- ---------------------------------------------------------------------------
-- 語意檢索 RPC
-- SECURITY DEFINER：飼主不得直讀整份語料，只能取回 top-k 片段。
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION match_knowledge_chunks(
    query_embedding VECTOR(384),
    match_count INT DEFAULT 5,
    filter_module TEXT DEFAULT NULL
)
RETURNS TABLE (
    id TEXT,
    content TEXT,
    metadata JSONB,
    module TEXT,
    source TEXT,
    similarity FLOAT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT
        kc.id,
        kc.content,
        kc.metadata,
        kc.module,
        kc.source,
        (1 - (kc.embedding <=> query_embedding))::FLOAT AS similarity
    FROM knowledge_chunks AS kc
    WHERE filter_module IS NULL
       OR kc.module = filter_module
    ORDER BY kc.embedding <=> query_embedding
    -- 上限 20：避免單次請求把整份語料撈走
    LIMIT LEAST(GREATEST(COALESCE(match_count, 5), 1), 20);
$$;

REVOKE ALL ON FUNCTION match_knowledge_chunks(VECTOR, INT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION match_knowledge_chunks(VECTOR, INT, TEXT)
    TO authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- 開啟但不給飼主 SELECT policy：讀取一律走上面的 RPC。
-- 寫入僅 service_role（bypass RLS）由 Lab 灌料腳本執行。
-- ---------------------------------------------------------------------------

ALTER TABLE knowledge_chunks ENABLE ROW LEVEL SECURITY;

COMMIT;
