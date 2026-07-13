import type { CBarqDimensionScores } from '@/lib/cBarqScoring';
import {
  C_BARQ_DIMENSIONS,
  type CBarqDimensionGroup,
  type CBarqDimensionKey,
} from '@/data/cBarqDimensions';
import { C_BARQ_TRAIT_NARRATIVES } from '@/data/cBarqTraitNarratives';
import {
  classifyCBarqScore,
  C_BARQ_SEVERITY_BAND_ZH,
  type CBarqSeverityBand,
} from '@/lib/mapCBarqToRadar';

export type CBarqSubscaleInsight = {
  key: CBarqDimensionKey;
  labelZh: string;
  group: CBarqDimensionGroup;
  score: number;
  band: CBarqSeverityBand;
  bandLabel: string;
  traitDescription: string;
  behaviorDescription: string;
  actionHint: string;
};

export type CBarqReportSummary = {
  headline: string;
  overview: string;
  traitNarrative: string;
  behaviorNarrative: string;
  elevatedSubscales: CBarqSubscaleInsight[];
  strengths: CBarqSubscaleInsight[];
  insights: CBarqSubscaleInsight[];
};

const ACTION_HINTS: Partial<Record<CBarqDimensionKey, { elevated: string; low: string }>> = {
  stranger_directed_aggression: {
    elevated: '建議減少強迫陌生人互動，採漸進式脫敏並諮詢行為獸醫。',
    low: '對陌生人反應溫和，維持正向社交經驗即可。',
  },
  owner_directed_aggression: {
    elevated: '護食或資源競爭需結構化訓練，避免對抗式懲罰。',
    low: '與飼主互動合作度高，可持續正向增強。',
  },
  dog_directed_aggression: {
    elevated: '散步遇犬需增加距離管理，考慮 muzzle 訓練與專業協助。',
    low: '與陌生犬互動穩定。',
  },
  dog_rivalry: {
    elevated: '多犬家庭建議分開餵食、建立資源儀式，必要時尋求行為師。',
    low: '與同住犬相處平和；若僅單犬飼養此項供參考。',
  },
  stranger_directed_fear: {
    elevated: '避免強迫接觸陌生人，以零食與距離強化安全感。',
    low: '對陌生人適應良好。',
  },
  nonsocial_fear: {
    elevated: '噪音脫敏與安全窩點可緩解；雷雨季可預先準備。',
    low: '對環境刺激適應力佳。',
  },
  dog_fear: {
    elevated: '與陌生犬互動採平行散步、漸進接近策略。',
    low: '犬社交信心足夠。',
  },
  separation_related_problems: {
    elevated: '建立離開儀式、嗅聞墊與短時分離練習；持續惡化請就醫。',
    low: '獨處適應力良好。',
  },
  attachment_attention_seeking: {
    elevated: '可透過獨立遊戲與固定作息降低過度依戀。',
    low: '依戀程度適中。',
  },
  trainability: {
    elevated: '建議短次數訓練、高頻獎勵，減少環境干擾。',
    low: '學習與服從表現佳，適合進階技能訓練。',
  },
  chasing: {
    elevated: '戶外需牽繩管理，提供替代嗅聞遊戲釋放本能。',
    low: '追逐衝動低，管理壓力小。',
  },
  excitability: {
    elevated: '出門前冷靜儀式可降低過度興奮。',
    low: '情緒喚起適中。',
  },
  touch_sensitivity: {
    elevated: '身體照護採脫敏與高價值零食配對，獸醫訪視可預約低壓時段。',
    low: '觸覺照護配合度高。',
  },
  energy_level: {
    elevated: '確保充足運動與心智刺激，避免過度疲勞。',
    low: '活動需求較低，注意高齡犬關節保護。',
  },
};

function buildInsight(
  key: CBarqDimensionKey,
  score: number,
): CBarqSubscaleInsight {
  const meta = C_BARQ_DIMENSIONS.find((d) => d.key === key)!;
  const band = classifyCBarqScore(score);
  const hints = ACTION_HINTS[key];
  const narrative = C_BARQ_TRAIT_NARRATIVES[key];
  const actionHint =
    band === 'elevated'
      ? (hints?.elevated ?? '建議持續觀察並記錄變化。')
      : (hints?.low ?? '此面向表現穩定。');

  return {
    key,
    labelZh: meta.labelZh,
    group: meta.group,
    score,
    band,
    bandLabel: C_BARQ_SEVERITY_BAND_ZH[band],
    traitDescription: narrative.traitZh,
    behaviorDescription: narrative.behaviors[band],
    actionHint,
  };
}

/**
 * 規則引擎產出 C-BARQ 行動建議摘要（僅描述寵物，非 LLM）。
 */
export function composeCBarqReportSummary(
  petName: string,
  dimensions: CBarqDimensionScores,
): CBarqReportSummary {
  const insights = (Object.keys(dimensions) as CBarqDimensionKey[]).map(
    (key) => buildInsight(key, dimensions[key]),
  );

  const elevatedSubscales = insights
    .filter((i) => i.band === 'elevated')
    .sort((a, b) => b.score - a.score);

  const strengths = insights
    .filter((i) => i.band === 'low')
    .sort((a, b) => a.score - b.score)
    .slice(0, 3);

  const aggressionElevated = elevatedSubscales.filter(
    (i) => i.group === 'aggression',
  ).length;
  const fearElevated = elevatedSubscales.filter((i) => i.group === 'fear').length;

  let headline = `${petName} 的 C-BARQ 行為輪廓`;
  if (elevatedSubscales.length === 0) {
    headline += '：整體落在友善常模範圍';
  } else if (aggressionElevated > 0 && fearElevated > 0) {
    headline += '：攻擊與恐懼面向均需留意';
  } else if (aggressionElevated > 0) {
    headline += '：攻擊性相關面向偏高';
  } else if (fearElevated > 0) {
    headline += '：恐懼／焦慮面向偏高';
  } else {
    headline += '：部分氣質面向偏高';
  }

  const overview =
    `本報告依 C-BARQ 14 子量表精簡版（Likert 0–4 均值映射 1–10）生成。` +
    `${petName} 共有 ${elevatedSubscales.length} 項子量表偏高。` +
    `此分析僅描述寵物行為特質，不涉及飼主性格評價。`;

  const topElevated = elevatedSubscales.slice(0, 2);
  const topStrengths = strengths.slice(0, 2);

  const traitNarrative =
    topElevated.length > 0
      ? `${petName} 的行為特質輪廓中，較需留意的面向為「${topElevated.map((i) => i.labelZh).join('」「')}」。` +
        topElevated.map((i) => i.traitDescription).join(' ')
      : `${petName} 在多數 C-BARQ 面向落在友善常模，整體氣質穩定、適應力佳。`;

  const behaviorNarrative =
    topElevated.length > 0
      ? `日常可觀察到：${topElevated.map((i) => i.behaviorDescription).join(' ')}` +
        (topStrengths.length > 0
          ? ` 相對優勢包括「${topStrengths.map((s) => s.labelZh).join('」「')}」：${topStrengths.map((s) => s.behaviorDescription).join(' ')}`
          : '')
      : topStrengths.length > 0
        ? `日常行為表現平和：${topStrengths.map((s) => s.behaviorDescription).join(' ')}`
        : `${petName} 的日常行為整體均衡，建議持續打卡紀錄以建立個人化基準。`;

  return {
    headline,
    overview,
    traitNarrative,
    behaviorNarrative,
    elevatedSubscales,
    strengths,
    insights,
  };
}
