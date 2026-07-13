import type { StreamingReportSection } from '@/components/StreamingReport';
import { composeTrendInsights } from '@/lib/trends/composeTrendInsights';
import { getPetMbtiProfile } from '@/data/petMbtiMatrix';
import type { HealthReportSnapshot } from '@/lib/reports/aggregateHealthReport';

export type HealthReportNarrative = {
  headline: string;
  streamingSections: StreamingReportSection[];
};

/**
 * 行為健康週報／月報敘述（Step 1 傳統聚合 + Step 3 串流呈現文案）。
 */
export function composeHealthReportNarrative(
  snapshot: HealthReportSnapshot,
): HealthReportNarrative {
  const { petName, periodLabel, periodDays, trends } = snapshot;
  const trendInsight = composeTrendInsights(petName, trends);
  const profile = getPetMbtiProfile(snapshot.mbtiType);

  const headline = `${petName} 行為健康${periodLabel}（近 ${periodDays} 天）`;

  const overviewBody = [
    trendInsight.headline,
    `連續打卡 ${snapshot.streakDays} 天。`,
    snapshot.openAlertCount > 0
      ? `目前有 ${snapshot.openAlertCount} 則開啟中的異常預警，建議優先觀察。`
      : '目前無開啟中的異常預警。',
  ].join(' ');

  const behaviorBody = [
    ...trendInsight.paragraphs,
    snapshot.externalEventCount > 0
      ? `此區間標註了 ${snapshot.externalEventCount} 則外部事件，可至趨勢頁交叉比對曲線波動。`
      : '可在趨勢頁標註就醫、煙火等外部事件，協助解讀行為變化。',
  ].join('\n\n');

  const baselineBody = [
    snapshot.activityBaseline != null
      ? `個人活動基準 ${snapshot.activityBaseline.toFixed(1)}／5。`
      : '活動基準尚在建立中，請持續打卡。',
    snapshot.emotionBaseline != null
      ? `個人情緒基準 ${snapshot.emotionBaseline.toFixed(1)}／5。`
      : '情緒基準尚在建立中。',
    snapshot.vitalityIndex != null
      ? `基準測驗活力指數 ${snapshot.vitalityIndex}／10、焦慮 ${snapshot.anxietyScore ?? '—'}／10。`
      : '完成 PET-MBTI 基準測驗後，報告將納入性格維度解讀。',
  ].join(' ');

  const careBody = profile
    ? `依 PET-MBTI ${snapshot.mbtiType}「${profile.titleZh}」：${profile.careTipsZh.join(' ')}`
    : '完成基準測驗後，照護建議將結合性格類型與近期打卡趨勢。';

  const alertBody =
    snapshot.recentAlertTitles.length > 0
      ? `近期預警：${snapshot.recentAlertTitles.join('、')}。請結合知識庫指引觀察 24–48 小時，若精神食慾惡化請就醫。`
      : '近期無需優先處理的預警；維持規律打卡即可追蹤個人基準變化。';

  const disclaimerBody =
    '本報告僅描述寵物行為與健康趨勢，不能取代獸醫診斷。分析對象為寵物本身，不涉及飼主性格評判。';

  return {
    headline,
    streamingSections: [
      { heading: '總覽', body: overviewBody },
      { heading: '行為趨勢', body: behaviorBody },
      { heading: '個人基準', body: baselineBody },
      { heading: '照護建議', body: careBody },
      { heading: '預警回顧', body: alertBody },
      { heading: '說明', body: disclaimerBody },
    ],
  };
}
