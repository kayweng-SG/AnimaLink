import type {
  ShareSnapshotAssessment,
  ShareSnapshotBenchmark,
  ShareSnapshotBehavior,
  ShareSnapshotPet,
  ShareSnapshotStatus,
  ShareSnapshotStatusParagraph,
} from '@/lib/share/shareTypes';

const LIFE_STAGE_ZH: Record<string, string> = {
  PUPPY: '幼犬',
  ADULT: '成犬',
  SENIOR: '高齡',
};

function scoreLabel(score: number | null | undefined): string {
  if (score == null) return '資料累積中';
  if (score >= 4) return '良好';
  if (score >= 3) return '穩定';
  return '需留意';
}

function flattenParagraphs(paragraphs: ShareSnapshotStatusParagraph[]): string {
  return paragraphs
    .map((p) => `${p.label}：${p.text.replace(/\n/g, ' ')}`)
    .join('\n');
}

function buildAssessmentParagraph(
  assessment: ShareSnapshotAssessment,
): ShareSnapshotStatusParagraph | null {
  const lines: string[] = [];

  if (assessment.mbtiType) {
    lines.push(`PET-MBTI 類型為 ${assessment.mbtiType}。`);
  }

  const metrics: string[] = [];
  if (assessment.vitalityIndex != null) {
    metrics.push(`活力指數 ${assessment.vitalityIndex}/10`);
  }
  if (assessment.anxietyScore != null) {
    metrics.push(`焦慮指數 ${assessment.anxietyScore}/10`);
  }
  if (metrics.length > 0) {
    lines.push(`${metrics.join('，')}。`);
  }

  if (assessment.completedAt) {
    lines.push(`最近測驗完成於 ${assessment.completedAt}。`);
  }

  if (lines.length === 0) return null;

  return {
    label: '性格測驗',
    text: lines.join('\n'),
  };
}

function buildBehaviorParagraph(
  behavior: ShareSnapshotBehavior,
  activity: number | null,
  emotion: number | null,
  activityState: string,
  emotionState: string,
): ShareSnapshotStatusParagraph {
  const lines: string[] = [
    `${behavior.dateRangeStart} 至 ${behavior.dateRangeEnd}，共打卡 ${behavior.checkInDays} 天。`,
  ];

  if (activity != null && emotion != null) {
    lines.push(
      `平均活動量 ${activity.toFixed(1)}/5（${activityState}）。`,
      `平均情緒 ${emotion.toFixed(1)}/5（${emotionState}）。`,
    );
  } else if (behavior.checkInDays === 0) {
    lines.push('此區間尚無打卡紀錄，建議持續每日紀錄以建立個人基準。');
  }

  return {
    label: '行為紀錄',
    text: lines.join('\n'),
  };
}

/**
 * 規則引擎產生狀態描述（分享快照用，非 LLM）。
 * 以分段摘要呈現，避免長句堆砌。
 */
export function composeShareStatusDescription(input: {
  pet: ShareSnapshotPet | null;
  assessment: ShareSnapshotAssessment | null;
  behavior: ShareSnapshotBehavior | null;
  openAlertCount: number;
  externalEventCount?: number;
  benchmark?: ShareSnapshotBenchmark | null;
}): ShareSnapshotStatus | null {
  const { pet, assessment, behavior, openAlertCount, externalEventCount = 0, benchmark } =
    input;
  if (!pet) return null;

  const tags: string[] = [];
  const lifeZh = LIFE_STAGE_ZH[pet.lifeStage] ?? pet.lifeStage;
  tags.push(lifeZh);
  if (assessment?.mbtiType) tags.push(`PET-MBTI ${assessment.mbtiType}`);

  const activity = behavior?.avgActivityLevel ?? null;
  const emotion = behavior?.avgEmotionLevel ?? null;
  const activityState = scoreLabel(activity);
  const emotionState = scoreLabel(emotion);

  if (activity != null) tags.push(`活動${activityState}`);
  if (emotion != null) tags.push(`情緒${emotionState}`);

  let headline = `${pet.name} 目前整體狀態：`;

  if (openAlertCount > 0) {
    headline += '有異常指標需觀察';
  } else if (activity != null && emotion != null) {
    headline +=
      activity >= 3.5 && emotion >= 3.5
        ? '活力與情緒表現穩定'
        : '部分指標偏低，建議持續紀錄';
  } else if (assessment?.vitalityIndex != null) {
    headline +=
      assessment.vitalityIndex >= 6 ? '性格活力偏高' : '性格表現溫和';
  } else {
    headline += '持續累積紀錄中';
  }

  const paragraphs: ShareSnapshotStatusParagraph[] = [
    {
      label: '基本概況',
      text: `${pet.name} 為${pet.breedLabel ?? '犬隻'}，目前處於${lifeZh}階段。`,
    },
  ];

  if (assessment) {
    const assessmentParagraph = buildAssessmentParagraph(assessment);
    if (assessmentParagraph) paragraphs.push(assessmentParagraph);
  }

  if (behavior) {
    paragraphs.push(
      buildBehaviorParagraph(
        behavior,
        activity,
        emotion,
        activityState,
        emotionState,
      ),
    );
  }

  if (externalEventCount > 0) {
    paragraphs.push({
      label: '外部事件',
      text: `區間內標註了 ${externalEventCount} 則外部事件（如就醫、煙火），可與每日曲線交叉比對波動。`,
    });
  }

  if (benchmark && benchmark.metrics.some((m) => m.petValue != null)) {
    paragraphs.push({
      label: '常模對比',
      text: benchmark.summaryText,
    });
  }

  if (openAlertCount > 0) {
    paragraphs.push({
      label: '預警提醒',
      text: `分享區間內有 ${openAlertCount} 則異常預警。\n建議留意活動量與情緒變化，必要時請就醫諮詢。`,
    });
  } else if (
    activity != null &&
    emotion != null &&
    (activity < 3.5 || emotion < 3.5)
  ) {
    paragraphs.push({
      label: '照護建議',
      text: '部分指標偏低，可增加嗅聞散步與安靜休息，並持續觀察 2–3 天。',
    });
  }

  paragraphs.push({
    label: '說明',
    text: '本摘要僅描述寵物行為狀態，供照護參考，不能取代獸醫診斷。',
  });

  return {
    headline,
    paragraphs,
    description: flattenParagraphs(paragraphs),
    tags,
  };
}

/** 舊快照若無 paragraphs，由 description 回補單段 */
export function normalizeStatusParagraphs(
  status: ShareSnapshotStatus,
): ShareSnapshotStatusParagraph[] {
  if (status.paragraphs?.length) return status.paragraphs;
  if (!status.description.trim()) return [];
  return [{ label: '摘要', text: status.description }];
}
