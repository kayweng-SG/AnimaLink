export type MetricStatusDescription = {
  statusLabel: string;
  hint: string;
};

/** 今日打卡即時分數（1–5 量表） */
function describeInstantScore(
  score: number,
  kind: 'physio' | 'emotion',
): MetricStatusDescription {
  if (score >= 4.5) {
    return kind === 'physio'
      ? {
          statusLabel: '活力充沛',
          hint: '起床、散步與遊戲表現佳，維持現有節奏即可。',
        }
      : {
          statusLabel: '情緒穩定',
          hint: '心情放鬆愉悅，適合進行親近互動或訓練。',
        };
  }
  if (score >= 3.5) {
    return kind === 'physio'
      ? {
          statusLabel: '活動正常',
          hint: '生理狀態在常規範圍，可照常安排散步與遊戲。',
        }
      : {
          statusLabel: '情緒平和',
          hint: '整體情緒穩定，持續觀察環境變化即可。',
        };
  }
  if (score >= 2.5) {
    return kind === 'physio'
      ? {
          statusLabel: '活動略低',
          hint: '活動量稍低於理想，可增加短次數嗅聞或散步。',
        }
      : {
          statusLabel: '情緒平淡',
          hint: '情緒略為平淡，可安排安撫遊戲或安靜陪伴。',
        };
  }
  return kind === 'physio'
    ? {
        statusLabel: '活力不足',
        hint: '活動量偏低，建議增加戶外時間並留意食慾與睡眠。',
      }
    : {
        statusLabel: '情緒需留意',
        hint: '情緒指標偏低，減少刺激並提供安全窩點觀察。',
      };
}

/** 測驗基準活力（1–10，越高越好） */
export function describeBaselineVitality(
  score: number | null | undefined,
): MetricStatusDescription | null {
  if (score == null) return null;

  if (score >= 7) {
    return {
      statusLabel: '活力型性格',
      hint: '基準測驗顯示精力與社交意願偏高，需充足運動釋放。',
    };
  }
  if (score >= 5) {
    return {
      statusLabel: '活力適中',
      hint: '整體活力落在常模中段，維持規律作息即可。',
    };
  }
  return {
    statusLabel: '活力溫和',
    hint: '基準活力偏低，偏好靜態陪伴，注意關節與體重管理。',
  };
}

/** 測驗基準焦慮（1–10，越高代表焦慮傾向越強） */
export function describeBaselineAnxiety(
  score: number | null | undefined,
): MetricStatusDescription | null {
  if (score == null) return null;

  if (score <= 3) {
    return {
      statusLabel: '情緒穩定',
      hint: '焦慮基準偏低，面對環境變化適應力佳。',
    };
  }
  if (score <= 6) {
    return {
      statusLabel: '偶有緊張',
      hint: '焦慮基準中等，陌生刺激時給予距離與零食配對。',
    };
  }
  return {
    statusLabel: '焦慮偏高',
    hint: '基準焦慮較高，建議建立可預測作息並必要時諮詢行為獸醫。',
  };
}

export function describeTodayPhysio(
  score: number | null | undefined,
): MetricStatusDescription | null {
  if (score == null) return null;
  return describeInstantScore(score, 'physio');
}

export function describeTodayEmotion(
  score: number | null | undefined,
): MetricStatusDescription | null {
  if (score == null) return null;
  return describeInstantScore(score, 'emotion');
}

/** 今日分數 vs 個人 Baseline（1–5 量表） */
export function describeVsPersonalBaseline(
  todayScore: number | null | undefined,
  baselineMean: number | null | undefined,
  kind: 'activity' | 'emotion',
): string | null {
  if (todayScore == null || baselineMean == null) return null;

  const delta = Math.round((todayScore - baselineMean) * 10) / 10;
  const abs = Math.abs(delta);

  if (abs <= 0.3) {
    return `與個人基準 ${baselineMean.toFixed(1)} 接近，維持既有節奏即可。`;
  }
  if (delta > 0.3) {
    return kind === 'activity'
      ? `高於個人基準 ${baselineMean.toFixed(1)}（+${delta.toFixed(1)}），活力不錯，注意別過度疲勞。`
      : `高於個人基準 ${baselineMean.toFixed(1)}（+${delta.toFixed(1)}），情緒較平日更好。`;
  }
  return kind === 'activity'
    ? `低於個人基準 ${baselineMean.toFixed(1)}（${delta.toFixed(1)}），可增加短散步或嗅聞遊戲。`
    : `低於個人基準 ${baselineMean.toFixed(1)}（${delta.toFixed(1)}），減少刺激並多陪伴觀察。`;
}

export function describeBenchmarkDelta(
  metricKey: string,
  delta: number | null,
): { statusLabel: string; hint: string } {
  if (delta == null) {
    return {
      statusLabel: '累積中',
      hint: '再多打卡幾天，就能與同齡常模溫和對比。',
    };
  }
  if (Math.abs(delta) <= 0.5) {
    return {
      statusLabel: '接近常模',
      hint: '與同齡常模接近，維持現有節奏即可。',
    };
  }
  if (delta < -0.5 && metricKey === 'activity_level') {
    return {
      statusLabel: '略低於常模',
      hint: '略低於常模不代表異常；高齡或安靜個性本來可能較低，合併精神差請就醫。',
    };
  }
  if (delta < -0.5 && metricKey === 'emotion_level') {
    return {
      statusLabel: '情緒偏低',
      hint: '可先減少刺激、增加嗅聞與安撫遊戲，持續觀察 2–3 天。',
    };
  }
  return {
    statusLabel: '高於常模',
    hint: '高於常模通常代表活力不錯，注意避免過度疲勞即可。',
  };
}
