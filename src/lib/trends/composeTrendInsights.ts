import type { BehaviorTrendSnapshot } from '@/lib/trends/aggregateBehaviorTrends';
import { EXTERNAL_EVENT_TYPE_LABELS } from '@/lib/trends/fetchExternalEvents';
import type { PetExternalEventRow } from '@/types/database';

export type TrendInsightSummary = {
  headline: string;
  paragraphs: string[];
};

function findLowScoreDays(snapshot: BehaviorTrendSnapshot): string[] {
  return snapshot.series
    .filter((point) => {
      if (point.checkInCount === 0) return false;
      const physio = point.physioScore;
      const emotion = point.emotionScore;
      return (physio != null && physio < 2.5) || (emotion != null && emotion < 2.5);
    })
    .map((point) => point.date);
}

function eventsNearLowDays(
  events: PetExternalEventRow[],
  lowDays: string[],
): PetExternalEventRow[] {
  if (lowDays.length === 0) return [];

  const lowDaySet = new Set(lowDays);
  return events.filter((event) => {
    const eventDay = event.event_date?.slice(0, 10);
    if (!eventDay) return false;
    if (lowDaySet.has(eventDay)) return true;

    const eventTime = new Date(eventDay).getTime();
    return lowDays.some((day) => {
      const diff = Math.abs(new Date(day).getTime() - eventTime);
      return diff <= 24 * 60 * 60 * 1000;
    });
  });
}

/**
 * 趨勢儀表板敘述（規則引擎，僅描述寵物行為）。
 */
export function composeTrendInsights(
  petName: string,
  snapshot: BehaviorTrendSnapshot,
  externalEvents: PetExternalEventRow[] = [],
): TrendInsightSummary {
  const { series, avgPhysio, avgEmotion, totalCheckIns, days } = snapshot;

  const daysWithData = series.filter((p) => p.checkInCount > 0).length;
  const latest = [...series].reverse().find((p) => p.checkInCount > 0);

  let headline = `${petName} 近 ${days} 天行為趨勢`;
  if (daysWithData === 0) {
    return {
      headline: `${headline}：尚無足夠打卡資料`,
      paragraphs: [
        '完成每日打卡後，系統會在此呈現活動量與情緒的時間序列變化。',
        '建議每天至少紀錄起床、散步與心情，以建立個人化基準曲線。',
      ],
    };
  }

  if (avgPhysio != null && avgEmotion != null) {
    headline +=
      avgPhysio >= 3.5 && avgEmotion >= 3.5
        ? '：整體活力與情緒穩定'
        : '：部分指標有波動，建議持續觀察';
  }

  const paragraphs: string[] = [
    `近 ${days} 天共打卡 ${totalCheckIns} 筆，有效紀錄天數 ${daysWithData} 天。`,
  ];

  if (avgPhysio != null) {
    paragraphs.push(
      `區間平均活動量（起床／散步／遊戲）為 ${avgPhysio.toFixed(1)}／5。`,
    );
  }
  if (avgEmotion != null) {
    paragraphs.push(`區間平均情緒指標為 ${avgEmotion.toFixed(1)}／5。`);
  }

  if (latest) {
    const physioNote =
      latest.physioScore != null
        ? `最近一日活動量 ${latest.physioScore.toFixed(1)}`
        : null;
    const emotionNote =
      latest.emotionScore != null
        ? `情緒 ${latest.emotionScore.toFixed(1)}`
        : null;
    const latestNotes = [physioNote, emotionNote].filter(Boolean).join('、');
    if (latestNotes) {
      paragraphs.push(`最新狀態：${latestNotes}。`);
    }
  }

  if (externalEvents.length > 0) {
    const eventLabels = externalEvents
      .slice(0, 4)
      .map(
        (event) =>
          `${event.event_date?.slice(5).replace('-', '/')} ${
            EXTERNAL_EVENT_TYPE_LABELS[event.event_type] ?? event.event_type
          }`,
      );
    paragraphs.push(
      `區間內標註了 ${externalEvents.length} 則外部事件（如${eventLabels.join('、')}），可與趨勢圖標記交叉比對。`,
    );

    const lowDays = findLowScoreDays(snapshot);
    const correlated = eventsNearLowDays(externalEvents, lowDays);
    if (correlated.length > 0) {
      const names = correlated
        .map(
          (event) =>
            EXTERNAL_EVENT_TYPE_LABELS[event.event_type] ?? event.event_type,
        )
        .join('、');
      paragraphs.push(
        `部分外部事件（${names}）出現在活動量或情緒偏低的日子前後，建議持續觀察是否為暫時性影響。`,
      );
    }
  }

  paragraphs.push(
    '此趨勢僅反映寵物行為紀錄，若持續偏低或劇烈波動，建議結合測驗報告並必要時諮詢獸醫。',
  );

  return { headline, paragraphs };
}
