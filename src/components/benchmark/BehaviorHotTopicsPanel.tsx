import { Link } from 'react-router-dom';
import { BEHAVIOR_HOT_TOPICS } from '@/data/behaviorHotTopics';
import type { BenchmarkMetricComparison } from '@/lib/benchmark/fetchBenchmarkComparison';

const KNOWLEDGE_PROMPTS: Record<string, string> = {
  activity_drop:
    '社群常討論的活動量相關行為問題，請給我居家觀察與訓練建議。',
  emotion_drop:
    '社群常討論的情緒相關行為問題，請給我壓力管理與安撫策略。',
};

type BehaviorHotTopicsPanelProps = {
  metrics?: BenchmarkMetricComparison[];
};

export default function BehaviorHotTopicsPanel({
  metrics = [],
}: BehaviorHotTopicsPanelProps) {
  const hasLowActivity = metrics.some(
    (m) =>
      m.metricKey === 'activity_level' &&
      m.deltaFromNorm != null &&
      m.deltaFromNorm < -0.5,
  );
  const hasLowEmotion = metrics.some(
    (m) =>
      m.metricKey === 'emotion_level' &&
      m.deltaFromNorm != null &&
      m.deltaFromNorm < -0.5,
  );

  return (
    <section className="rounded-2xl border border-rose-100 bg-gradient-to-br from-rose-50/60 to-white p-4 shadow-sm">
      <h2 className="text-sm font-bold text-gray-900">行為問題社群熱度</h2>
      <p className="mt-0.5 text-[10px] text-gray-500">
        全站飼主最常搜尋與討論的主題（種子排行，後續接 analytics）
      </p>

      <ol className="mt-4 space-y-2.5">
        {BEHAVIOR_HOT_TOPICS.map((topic) => {
          const prompt =
            KNOWLEDGE_PROMPTS[topic.knowledgeTopic] ??
            `請介紹「${topic.label}」的常見成因與居家處置。`;
          const chatHref = `/chat?prompt=${encodeURIComponent(prompt)}`;
          const isRelevant =
            (topic.knowledgeTopic === 'activity_drop' && hasLowActivity) ||
            (topic.knowledgeTopic === 'emotion_drop' && hasLowEmotion);

          return (
            <li
              key={topic.topicKey}
              className={`rounded-xl border px-3 py-2.5 ${
                isRelevant
                  ? 'border-rose-200 bg-rose-50/80'
                  : 'border-gray-100 bg-white'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-gray-800">
                    <span className="mr-1 text-rose-500">#{topic.rank}</span>
                    {topic.label}
                  </p>
                  <p className="mt-0.5 text-[10px] leading-relaxed text-gray-500">
                    {topic.summary}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-rose-100 px-2 py-0.5 text-[9px] font-bold text-rose-700">
                  熱度 {topic.heatScore}
                </span>
              </div>
              {isRelevant && (
                <p className="mt-1.5 text-[10px] font-medium text-rose-700">
                  與你寵物目前的常模偏離相關，建議參考
                </p>
              )}
              <Link
                to={chatHref}
                className="mt-1.5 inline-flex text-[10px] font-bold text-rose-600 underline-offset-2 hover:underline"
              >
                向 AI 諮詢此主題 →
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
