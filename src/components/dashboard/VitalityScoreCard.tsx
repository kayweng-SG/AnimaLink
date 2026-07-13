import {
  describeBaselineAnxiety,
  describeBaselineVitality,
  describeTodayEmotion,
  describeTodayPhysio,
  describeVsPersonalBaseline,
} from '@/lib/dashboard/describeDashboardMetrics';

type VitalityScoreCardProps = {
  vitalityIndex: number | null;
  anxietyScore: number | null;
  todayPhysioScore: number | null;
  todayEmotionScore: number | null;
  hasAssessment: boolean;
  mbtiType?: string | null;
  personalBaselineActivity?: number | null;
  personalBaselineEmotion?: number | null;
};

function MetricBlock({
  title,
  score,
  maxScore,
  subtitle,
  statusLabel,
  hint,
  tone,
  baselineHint,
}: {
  title: string;
  score: number | string;
  maxScore: number;
  subtitle: string;
  statusLabel?: string;
  hint?: string;
  baselineHint?: string | null;
  tone: 'sky' | 'violet' | 'orange' | 'amber';
}) {
  const toneClasses = {
    sky: {
      box: 'bg-sky-50',
      title: 'text-sky-700',
      score: 'text-sky-800',
      sub: 'text-sky-600/80',
      badge: 'bg-sky-600 text-white shadow-sm',
      hint: 'text-sky-700/80',
    },
    violet: {
      box: 'bg-violet-50',
      title: 'text-violet-700',
      score: 'text-violet-800',
      sub: 'text-violet-600/80',
      badge: 'bg-violet-600 text-white shadow-sm',
      hint: 'text-violet-700/80',
    },
    orange: {
      box: 'bg-orange-50',
      title: 'text-orange-600',
      score: 'text-orange-700',
      sub: 'text-orange-500/80',
      badge: 'bg-orange-600 text-white shadow-sm',
      hint: 'text-orange-700/80',
    },
    amber: {
      box: 'bg-amber-50',
      title: 'text-amber-700',
      score: 'text-amber-800',
      sub: 'text-amber-600/80',
      badge: 'bg-amber-600 text-white shadow-sm',
      hint: 'text-amber-800/80',
    },
  }[tone];

  return (
    <div className={`rounded-xl px-3 py-2.5 ${toneClasses.box}`}>
      <p className={`text-[10px] font-bold ${toneClasses.title}`}>{title}</p>
      <div className="mt-0.5 flex items-baseline gap-2">
        <p className={`text-2xl font-black ${toneClasses.score}`}>{score}</p>
        {statusLabel && (
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${toneClasses.badge}`}
          >
            {statusLabel}
          </span>
        )}
      </div>
      <p className={`text-[10px] ${toneClasses.sub}`}>
        / {maxScore} · {subtitle}
      </p>
      {hint && (
        <p className={`mt-1.5 text-[10px] leading-relaxed ${toneClasses.hint}`}>
          {hint}
        </p>
      )}
      {baselineHint && (
        <p className={`mt-1 text-[10px] leading-relaxed font-medium ${toneClasses.hint}`}>
          {baselineHint}
        </p>
      )}
    </div>
  );
}

export default function VitalityScoreCard({
  vitalityIndex,
  anxietyScore,
  todayPhysioScore,
  todayEmotionScore,
  hasAssessment,
  mbtiType,
  personalBaselineActivity,
  personalBaselineEmotion,
}: VitalityScoreCardProps) {
  const hasTodayScores =
    todayPhysioScore != null || todayEmotionScore != null;

  const physioDesc = describeTodayPhysio(todayPhysioScore);
  const emotionDesc = describeTodayEmotion(todayEmotionScore);
  const vitalityDesc = describeBaselineVitality(vitalityIndex);
  const anxietyDesc = describeBaselineAnxiety(anxietyScore);
  const physioBaselineHint = describeVsPersonalBaseline(
    todayPhysioScore,
    personalBaselineActivity,
    'activity',
  );
  const emotionBaselineHint = describeVsPersonalBaseline(
    todayEmotionScore,
    personalBaselineEmotion,
    'emotion',
  );

  return (
    <section className="mb-4 rounded-2xl border border-orange-100 bg-white/90 p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-gray-400">生理與情緒指標</p>
        {mbtiType && (
          <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-700">
            PET-MBTI {mbtiType}
          </span>
        )}
      </div>

      {hasTodayScores ? (
        <div className="mt-3 grid grid-cols-2 gap-3">
          <MetricBlock
            title="今日活動量"
            score={todayPhysioScore ?? '—'}
            maxScore={5}
            subtitle="即時 · 起床／散步／遊戲"
            statusLabel={physioDesc?.statusLabel}
            hint={physioDesc?.hint}
            baselineHint={physioBaselineHint}
            tone="sky"
          />
          <MetricBlock
            title="今日情緒"
            score={todayEmotionScore ?? '—'}
            maxScore={5}
            subtitle="即時 · 心情打卡"
            statusLabel={emotionDesc?.statusLabel}
            hint={emotionDesc?.hint}
            baselineHint={emotionBaselineHint}
            tone="violet"
          />
        </div>
      ) : (
        <p className="mt-2 text-xs text-gray-400">
          完成今日打卡後，將顯示活動量／情緒即時分數與狀態描述
        </p>
      )}

      {hasAssessment && vitalityIndex != null && anxietyScore != null ? (
        <div className="mt-3 grid grid-cols-2 gap-3 border-t border-orange-50 pt-3">
          <MetricBlock
            title="基準活力"
            score={vitalityIndex}
            maxScore={10}
            subtitle="測驗 · 性格活力"
            statusLabel={vitalityDesc?.statusLabel}
            hint={vitalityDesc?.hint}
            tone="orange"
          />
          <MetricBlock
            title="基準焦慮"
            score={anxietyScore}
            maxScore={10}
            subtitle="測驗 · 越低越穩定"
            statusLabel={anxietyDesc?.statusLabel}
            hint={anxietyDesc?.hint}
            tone="amber"
          />
        </div>
      ) : !hasTodayScores ? (
        <>
          <p className="mt-2 text-3xl font-black text-gray-300">—</p>
          <p className="mt-1 text-xs text-gray-400">
            完成基準測驗後，將顯示活力／焦慮基準指數與狀態描述
          </p>
        </>
      ) : null}
    </section>
  );
}
