import { useEffect, useState, type ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import LoadingScreen from '@/components/ui/LoadingScreen';
import { AnalyticsEvents } from '@/lib/analyticsEvents';
import { trackEvent } from '@/lib/analytics';
import { fetchShareByToken } from '@/lib/share/fetchShareByToken';
import { normalizeStatusParagraphs } from '@/lib/share/composeShareStatusDescription';
import type {
  ShareSnapshotAssessment,
  ShareSnapshotBehavior,
  ShareSnapshotBenchmark,
  ShareSnapshotExternalEvent,
  ShareSnapshotPayload,
  ShareSnapshotAlert,
} from '@/lib/share/shareTypes';
import { getAlertMetricLabel, ALERT_SEVERITY_LABELS } from '@/lib/alerts/describeAlert';
import { getSupabaseClient } from '@/lib/supabaseClient';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';

const LIFE_STAGE_LABELS: Record<string, string> = {
  PUPPY: '幼犬',
  ADULT: '成犬',
  SENIOR: '高齡',
};

function SnapshotSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
      <h2 className="text-sm font-bold text-gray-800">{title}</h2>
      <div className="mt-2 text-sm text-gray-600">{children}</div>
    </section>
  );
}

function ScoreBar({ score, max = 10 }: { score: number; max?: number }) {
  const pct = Math.min(100, Math.max(0, (score / max) * 100));
  return (
    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
      <div
        className="h-full rounded-full bg-orange-400 transition-all"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

function AssessmentSection({ assessment }: { assessment: ShareSnapshotAssessment }) {
  const hasDimensions = assessment.dimensions.length > 0;

  return (
    <SnapshotSection title="測驗結果">
      <p>框架：{assessment.framework}</p>
      {assessment.mbtiType && <p>PET-MBTI：{assessment.mbtiType}</p>}
      {assessment.vitalityIndex != null && (
        <p>活力指數：{assessment.vitalityIndex} / 10</p>
      )}
      {assessment.anxietyScore != null && (
        <p>焦慮指標：{assessment.anxietyScore} / 10</p>
      )}
      {assessment.summaryText && (
        <p className="mt-2 text-xs leading-relaxed text-gray-500">
          {assessment.summaryText}
        </p>
      )}
      {hasDimensions && (
        <ul className="mt-3 space-y-2">
          {assessment.dimensions.map((dim) => (
            <li key={dim.key}>
              <div className="flex items-center justify-between text-xs">
                <span>{dim.label}</span>
                <span className="font-bold text-orange-600">{dim.score}/10</span>
              </div>
              <ScoreBar score={dim.score} max={10} />
            </li>
          ))}
        </ul>
      )}
    </SnapshotSection>
  );
}

function BehaviorSection({ behavior }: { behavior: ShareSnapshotBehavior }) {
  return (
    <SnapshotSection title="行為匯總">
      <p>
        區間：{behavior.dateRangeStart} ~ {behavior.dateRangeEnd}
      </p>
      <p>打卡天數：{behavior.checkInDays} 天</p>
      {behavior.avgActivityLevel != null && (
        <p>平均活動量：{behavior.avgActivityLevel.toFixed(1)} / 5</p>
      )}
      {behavior.avgEmotionLevel != null && (
        <p>平均情緒：{behavior.avgEmotionLevel.toFixed(1)} / 5</p>
      )}
      {(behavior.activityBaseline != null || behavior.emotionBaseline != null) && (
        <p className="mt-1 text-xs text-gray-500">
          個人基準：
          {behavior.activityBaseline != null &&
            ` 活動 ${behavior.activityBaseline.toFixed(1)}`}
          {behavior.emotionBaseline != null &&
            ` · 情緒 ${behavior.emotionBaseline.toFixed(1)}`}
        </p>
      )}
      {behavior.summaryText && (
        <p className="mt-2 text-xs leading-relaxed text-gray-500">
          {behavior.summaryText}
        </p>
      )}
      {behavior.categories.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {behavior.categories.map((cat) => (
            <li
              key={cat.subCategory}
              className="flex items-center justify-between rounded-lg bg-gray-50 px-2.5 py-1.5 text-xs"
            >
              <span>{cat.label}</span>
              <span className="text-gray-500">
                {cat.recordCount} 筆
                {cat.avgRating != null ? ` · ${cat.avgRating.toFixed(1)}/5` : ''}
              </span>
            </li>
          ))}
        </ul>
      )}
      {(behavior.dailySeries?.length ?? 0) > 0 && (
        <div className="mt-3 overflow-x-auto">
          <p className="mb-1 text-[10px] font-bold text-gray-500">每日曲線</p>
          <table className="w-full min-w-[240px] text-[10px]">
            <thead>
              <tr className="text-gray-400">
                <th className="py-1 text-left">日期</th>
                <th className="py-1 text-right">活動</th>
                <th className="py-1 text-right">情緒</th>
              </tr>
            </thead>
            <tbody>
              {behavior.dailySeries!.map((point) => (
                <tr key={point.date} className="border-t border-gray-100">
                  <td className="py-1">{point.date}</td>
                  <td className="py-1 text-right">
                    {point.activityLevel != null ? point.activityLevel.toFixed(1) : '—'}
                  </td>
                  <td className="py-1 text-right">
                    {point.emotionLevel != null ? point.emotionLevel.toFixed(1) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SnapshotSection>
  );
}

function BenchmarkSection({ benchmark }: { benchmark: ShareSnapshotBenchmark }) {
  return (
    <SnapshotSection title="常模對比">
      <p className="text-xs text-gray-500">{benchmark.summaryText}</p>
      <ul className="mt-3 space-y-2">
        {benchmark.metrics.map((metric) => (
          <li key={metric.metricKey} className="rounded-lg bg-gray-50 px-2.5 py-2 text-xs">
            <p className="font-bold text-gray-800">{metric.metricLabel}</p>
            <p className="mt-0.5 text-gray-600">
              個人 {metric.petValue != null ? metric.petValue.toFixed(1) : '—'} vs 常模 P50{' '}
              {metric.normP50.toFixed(1)}
            </p>
            <p className="mt-1 text-[10px] text-gray-500">{metric.reassurance}</p>
          </li>
        ))}
      </ul>
    </SnapshotSection>
  );
}

function ExternalEventsSection({ events }: { events: ShareSnapshotExternalEvent[] }) {
  return (
    <SnapshotSection title="外部事件">
      <ul className="space-y-2">
        {events.map((event) => (
          <li key={`${event.eventDate}-${event.eventType}`} className="text-xs">
            <span className="font-bold text-violet-700">{event.eventDate}</span>
            <span className="text-gray-800"> · {event.eventTypeLabel}</span>
            {event.note && <p className="mt-0.5 text-gray-500">{event.note}</p>}
          </li>
        ))}
      </ul>
    </SnapshotSection>
  );
}

function AlertsSection({ alerts }: { alerts: ShareSnapshotAlert[] }) {
  return (
    <SnapshotSection title="異常預警">
      <ul className="space-y-3">
        {alerts.map((alert, i) => (
          <li key={`${alert.metricKey}-${i}`} className="rounded-lg bg-amber-50 px-2.5 py-2 text-xs">
            <p className="font-bold text-gray-900">
              {getAlertMetricLabel(alert.metricKey)}
              <span className="ml-2 font-normal text-amber-800">
                {ALERT_SEVERITY_LABELS[alert.severity] ?? alert.severity}
              </span>
            </p>
            {alert.deltaPercent != null && (
              <p className="mt-0.5 text-amber-900">
                較個人基準下降 {alert.deltaPercent}%
              </p>
            )}
            {alert.guidanceTitle && (
              <p className="mt-1 font-bold text-gray-800">{alert.guidanceTitle}</p>
            )}
            {alert.guidanceBody && (
              <p className="mt-1 whitespace-pre-line text-gray-600">{alert.guidanceBody}</p>
            )}
          </li>
        ))}
      </ul>
    </SnapshotSection>
  );
}

function normalizePayload(raw: ShareSnapshotPayload): ShareSnapshotPayload {
  return {
    ...raw,
    version: raw.version >= 2 ? raw.version : 2,
    statusDescription: raw.statusDescription ?? null,
    externalEvents: raw.externalEvents ?? null,
    benchmark: raw.benchmark ?? null,
    assessment: raw.assessment
      ? {
          ...raw.assessment,
          vitalityIndex: raw.assessment.vitalityIndex ?? null,
          anxietyScore: raw.assessment.anxietyScore ?? null,
          dimensions: raw.assessment.dimensions ?? [],
          summaryText: raw.assessment.summaryText ?? '',
        }
      : null,
    behaviorSummary: raw.behaviorSummary
      ? {
          ...raw.behaviorSummary,
          categories: raw.behaviorSummary.categories ?? [],
          dailySeries: raw.behaviorSummary.dailySeries ?? [],
          activityBaseline: raw.behaviorSummary.activityBaseline ?? null,
          emotionBaseline: raw.behaviorSummary.emotionBaseline ?? null,
          summaryText: raw.behaviorSummary.summaryText ?? '',
        }
      : null,
    alerts: raw.alerts?.map((alert) => ({
      ...alert,
      guidanceBody: alert.guidanceBody ?? null,
      deltaPercent: alert.deltaPercent ?? null,
      baselineValue: alert.baselineValue ?? null,
      currentValue: alert.currentValue ?? null,
    })) ?? null,
  };
}

export default function ShareViewPage() {
  const { token } = useParams<{ token: string }>();
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [message, setMessage] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [payload, setPayload] = useState<ShareSnapshotPayload | null>(null);

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('無效的分享連結');
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      setStatus('error');
      setMessage('服務尚未設定');
      return;
    }

    void (async () => {
      try {
        const result = await fetchShareByToken(supabase, token);
        if (result.status === 'error') {
          setStatus('error');
          setMessage(result.message);
          return;
        }

        setPayload(normalizePayload(result.payload));
        setExpiresAt(result.expiresAt);
        setStatus('ready');
        trackEvent(AnalyticsEvents.SHARE_LINK_VIEWED, { share_token: token });
      } catch (error) {
        setStatus('error');
        setMessage(getErrorMessage(error));
      }
    })();
  }, [token]);

  if (status === 'loading') {
    return <LoadingScreen />;
  }

  if (status === 'error' || !payload) {
    return (
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-8">
        <div className="w-full max-w-sm rounded-3xl border border-orange-100 bg-white p-8 text-center shadow-lg">
          <p className="text-3xl" aria-hidden>
            🔒
          </p>
          <h1 className="mt-3 text-lg font-bold text-gray-900">無法查看分享內容</h1>
          <p className="mt-2 text-sm text-gray-500">{message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-gradient-to-br from-orange-50 via-amber-50/80 to-white px-6 pb-6 pt-10">
        <header className="mb-6 text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-orange-500">
            AnimaLink 限時報告
          </p>
          <h1 className="mt-1 text-xl font-black text-gray-900">
            {payload.pet?.name ?? '寵物'} 行為摘要
          </h1>
          {expiresAt && (
            <p className="mt-1 text-xs text-gray-500">
              連結將於{' '}
              {new Date(expiresAt).toLocaleString('zh-TW', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}{' '}
              失效
            </p>
          )}
        </header>

        <div className="space-y-3">
          {payload.statusDescription && (
            <section className="rounded-2xl border border-orange-200 bg-gradient-to-br from-orange-50 to-amber-50/80 p-4 shadow-sm">
              <p className="text-xs font-bold text-orange-800">狀態描述</p>
              <p className="mt-2 text-sm font-bold leading-relaxed text-gray-900">
                {payload.statusDescription.headline}
              </p>
              <div className="mt-3 space-y-2">
                {normalizeStatusParagraphs(payload.statusDescription).map((paragraph) => (
                  <div
                    key={paragraph.label}
                    className="rounded-xl border border-orange-100 bg-white/80 px-3 py-2"
                  >
                    <p className="text-[10px] font-bold text-orange-700">{paragraph.label}</p>
                    <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-gray-600">
                      {paragraph.text}
                    </p>
                  </div>
                ))}
              </div>
              {payload.statusDescription.tags.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {payload.statusDescription.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-orange-700"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </section>
          )}

          {payload.pet && (
            <SnapshotSection title="寵物檔案">
              <p>品種：{payload.pet.breedLabel ?? '未設定'}</p>
              <p>
                生命階段：
                {LIFE_STAGE_LABELS[payload.pet.lifeStage] ?? payload.pet.lifeStage}
              </p>
              {payload.pet.currentWeightKg != null && (
                <p>體重：{payload.pet.currentWeightKg} kg</p>
              )}
            </SnapshotSection>
          )}

          {payload.assessment && <AssessmentSection assessment={payload.assessment} />}

          {payload.behaviorSummary && (
            <BehaviorSection behavior={payload.behaviorSummary} />
          )}

          {payload.benchmark && <BenchmarkSection benchmark={payload.benchmark} />}

          {payload.externalEvents && payload.externalEvents.length > 0 && (
            <ExternalEventsSection events={payload.externalEvents} />
          )}

          {payload.alerts && payload.alerts.length > 0 && (
            <AlertsSection alerts={payload.alerts} />
          )}

          {payload.owner && (
            <SnapshotSection title="飼主">
              <p>暱稱：{payload.owner.displayName}</p>
            </SnapshotSection>
          )}
        </div>

        <p className="mt-6 text-center text-[10px] text-gray-400">
          本報告為飼主授權之限時快照，不構成獸醫診斷。
        </p>
      </div>
  );
}
