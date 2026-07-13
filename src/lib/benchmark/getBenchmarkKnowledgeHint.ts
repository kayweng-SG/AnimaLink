import type { BenchmarkMetricComparison } from '@/lib/benchmark/fetchBenchmarkComparison';

export type BenchmarkKnowledgeHint = {
  title: string;
  body: string;
  chatPrompt: string;
};

const KNOWLEDGE_HINTS: Record<string, BenchmarkKnowledgeHint> = {
  activity_drop: {
    title: '活動量偏低時怎麼辦？',
    body: '若活動量低於常模，先排除發燒、跛行與疼痛；24 小時內以休息與短距離嗅聞散步為主，合併精神極差請就醫。',
    chatPrompt: '我的狗最近活動量低於同齡常模，請給我居家觀察步驟與何時該就醫的建議。',
  },
  emotion_drop: {
    title: '情緒指標偏低時怎麼辦？',
    body: '可減少刺激、提供安全窩點與嗅聞遊戲；若合併食慾廢絕或自傷行為，建議預約獸醫評估。',
    chatPrompt: '我的狗情緒分數偏低，請給我壓力管理與安撫的具體做法。',
  },
};

export function getBenchmarkKnowledgeHint(
  metric: BenchmarkMetricComparison,
): BenchmarkKnowledgeHint | null {
  if (metric.deltaFromNorm == null || Math.abs(metric.deltaFromNorm) <= 0.5) {
    return null;
  }

  if (metric.deltaFromNorm < -0.5) {
    const key =
      metric.metricKey === 'emotion_level' ? 'emotion_drop' : 'activity_drop';
    return KNOWLEDGE_HINTS[key] ?? null;
  }

  return null;
}
