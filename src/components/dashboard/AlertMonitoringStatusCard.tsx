import { Link } from 'react-router-dom';
import type { PersonalBaselinesSnapshot } from '@/lib/baseline/fetchPetMetricBaselines';
import type { AlertEventRow } from '@/types/database';

const MIN_BASELINE_SAMPLES = 3;

type AlertMonitoringStatusCardProps = {
  openAlerts: AlertEventRow[];
  personalBaselines: PersonalBaselinesSnapshot;
  todayPhysioScore: number | null;
  todayEmotionScore: number | null;
};

export default function AlertMonitoringStatusCard({
  openAlerts,
  personalBaselines,
  todayPhysioScore,
  todayEmotionScore,
}: AlertMonitoringStatusCardProps) {
  if (openAlerts.length > 0) return null;

  const activitySamples = personalBaselines.activity?.sampleCount ?? 0;
  const emotionSamples = personalBaselines.emotion?.sampleCount ?? 0;
  const maxSamples = Math.max(activitySamples, emotionSamples);
  const alertsReady =
    activitySamples >= MIN_BASELINE_SAMPLES &&
    emotionSamples >= MIN_BASELINE_SAMPLES;

  if (!alertsReady) {
    const daysRemaining = Math.max(0, MIN_BASELINE_SAMPLES - maxSamples);
    return (
      <section className="mb-4 rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-4 shadow-sm">
        <div className="flex items-start gap-3">
          <span className="text-2xl" aria-hidden>
            🛡️
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-amber-700">智能預警建立中</p>
            <p className="mt-1 text-sm text-gray-700">
              已累積 <span className="font-bold">{maxSamples}</span>／
              {MIN_BASELINE_SAMPLES} 天個人基準資料
            </p>
            <p className="mt-2 text-[11px] leading-relaxed text-gray-600">
              {daysRemaining > 0
                ? `再堅持約 ${daysRemaining} 天每日打卡，系統就能比對個人基準並在異常時顯示紅色預警卡。`
                : '基準即將就緒，完成今日打卡後將開始監測。'}
            </p>
          </div>
        </div>
      </section>
    );
  }

  const hasTodayData = todayPhysioScore != null || todayEmotionScore != null;

  return (
    <section className="mb-4 rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50/80 to-white p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <span className="text-2xl" aria-hidden>
          ✅
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-emerald-700">今日暫無異常預警</p>
          <p className="mt-1 text-[11px] leading-relaxed text-gray-600">
            {hasTodayData
              ? '活動量與情緒指標尚在個人基準範圍內，系統會持續監測。'
              : '完成今日起床、散步或心情打卡後，系統會即時比對個人基準。'}
          </p>
          {hasTodayData && (
            <p className="mt-2 text-[10px] text-gray-500">
              今日活動量 {todayPhysioScore ?? '—'}／5 · 情緒{' '}
              {todayEmotionScore ?? '—'}／5
            </p>
          )}
          <Link
            to="/alerts"
            className="mt-3 inline-block text-[11px] font-bold text-orange-700 underline"
          >
            前往預警中心 →
          </Link>
        </div>
      </div>
    </section>
  );
}
