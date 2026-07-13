import type { SupabaseClient } from '@supabase/supabase-js';
import { matchExternalCorpus } from '@/lib/rag/externalCorpusSnippets';
import type { RagCitation } from '@/lib/rag/ragTypes';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

const TOPIC_KEYWORDS: Record<string, string[]> = {
  activity_drop: ['活動', '散步', '運動', 'activity', 'walk', '疲倦', '沒精神'],
  emotion_drop: ['情緒', '焦慮', '壓力', 'mood', 'anxiety', '害怕', '緊張'],
};

function inferTopics(query: string): string[] {
  const normalized = query.toLowerCase();
  const topics: string[] = [];
  for (const [topic, keywords] of Object.entries(TOPIC_KEYWORDS)) {
    if (keywords.some((kw) => normalized.includes(kw.toLowerCase()))) {
      topics.push(topic);
    }
  }
  return topics;
}

/** 雙軌檢索：知識庫 + 外部語料種子 */
export async function retrieveKnowledgeCitations(
  supabase: SupabaseClient<Database>,
  query: string,
  locale: 'zh-TW' | 'en' = 'zh-TW',
): Promise<RagCitation[]> {
  const citations: RagCitation[] = [];

  try {
    const topics = inferTopics(query);

    if (topics.length > 0) {
      const { data, error } = await withTimeout(
        supabase
          .from('knowledge_document')
          .select('title, body, source, locale, topic')
          .in('topic', topics)
          .eq('locale', locale)
          .limit(2),
        REQUEST_TIMEOUT_MS,
        '檢索知識庫逾時',
      );

      if (error) throw error;

      for (const doc of data ?? []) {
        citations.push({
          source: 'knowledge_document',
          title: doc.title,
          excerpt: doc.body.slice(0, 180),
          locale: doc.locale ?? locale,
        });
      }
    }

    for (const snippet of matchExternalCorpus(query, locale)) {
      citations.push({
        source: 'external_corpus',
        title: `${snippet.source}: ${snippet.title}`,
        excerpt: snippet.excerpt,
        locale: snippet.locale,
      });
    }

    return citations.slice(0, 4);
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法檢索參考語料'));
  }
}
