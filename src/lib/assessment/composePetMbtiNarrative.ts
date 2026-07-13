import type { PetMbtiAxisKey } from '@/data/petMbtiMatrix';
import {
  PET_MBTI_AXIS_LABEL_ZH,
  getPetMbtiProfile,
} from '@/data/petMbtiMatrix';
import {
  PET_MBTI_DIMENSION_TITLE_ZH,
  resolveAxisPoleTraits,
} from '@/data/petMbtiAxisReference';
import { getPetMbtiMatrixSummary } from '@/data/petMbtiMatrixSummaries';
import type { CBarqDimensionScores } from '@/lib/cBarqScoring';
import type { PetMbtiDerivationResult } from '@/lib/assessment/derivePetMbtiType';
import {
  classifyCBarqScore,
  type RadarDimensions,
} from '@/lib/mapCBarqToRadar';
import { C_BARQ_DIMENSION_LABEL_ZH, type CBarqDimensionKey } from '@/data/cBarqDimensions';

export type PetMbtiAxisInsight = {
  axis: PetMbtiAxisKey;
  dimensionTitle: string;
  poleLabel: string;
  poleTraits: string[];
  score: number;
  traitNarrative: string;
  behaviorNarrative: string;
};

export type PetMbtiStreamingSection = {
  heading: string;
  body: string;
};

export type PetMbtiDeepNarrative = {
  /** 對齊 16 型矩陣的關鍵詞標籤 */
  traitKeywords: string[];
  /** 矩陣式一句話總結 */
  matrixSummary: string;
  personalityParagraph: string;
  behaviorParagraph: string;
  socialParagraph: string;
  careParagraph: string;
  axisInsights: PetMbtiAxisInsight[];
  /** 分段洞察報告（供串流 UI 使用） */
  streamingSections: PetMbtiStreamingSection[];
  /** @deprecated 請改用 streamingSections */
  streamingText: string;
};

const AXIS_TRAIT_NARRATIVES: Record<
  PetMbtiAxisKey,
  { high: string; low: string }
> = {
  EI: {
    high: '整體外向、活力充沛，對人與環境刺激反應積極，較快進入探索狀態。',
    low: '內斂謹慎，需要暖身時間才願意放鬆，偏好熟悉的人與固定作息。',
  },
  SN: {
    high: '服從常規、學習意願高，較少被獵捕本能帶走，適合結構化訓練。',
    low: '好奇探索、嗅聞驅動強，散步易分心，需要更多嗅聞與自主選擇機會。',
  },
  TF: {
    high: '情感依附深、對飼主情緒敏感，分離或忽略時較易焦慮。',
    low: '相對獨立理智，能自行安排休息與玩耍，對過度擁抱耐受度較低。',
  },
  JP: {
    high: '領地意識與環境警戒較強，對變動與陌生刺激保持紀律性防衛。',
    low: '隨性彈性、適應力佳，對環境變化與新刺激較能泰然處之。',
  },
};

const AXIS_BEHAVIOR_NARRATIVES: Record<
  PetMbtiAxisKey,
  { high: string; low: string }
> = {
  EI: {
    high: '回家時興奮跳躍、訪客進門主動迎接，狗公園願意主動社交。',
    low: '訪客初到會觀望或退後，更享受安靜依偎與固定散步路線。',
  },
  SN: {
    high: '指令回應快、在家規矩明確，較少突然爆衝追松鼠。',
    low: '散步時頻繁嗅聞、對新氣味著迷，可能「選擇性失聰」。',
  },
  TF: {
    high: '飼主情緒低落時會靠近安慰，獨處時可能吠叫或跟隨。',
    low: '能獨處數小時玩玩具，被過度打擾時會起身離開。',
  },
  JP: {
    high: '對門外聲響、陌生犬接近會警戒吠叫，作息規律且重視領地。',
    low: '搬家或家具 rearrange 後較快適應，雷雨時多半能自行安撫。',
  },
};

function axisIntensity(score: number): 'high' | 'mid' | 'low' {
  if (score >= 7) return 'high';
  if (score <= 4) return 'low';
  return 'mid';
}

function blendAxisNarrative(
  axis: PetMbtiAxisKey,
  score: number,
  kind: 'trait' | 'behavior',
): string {
  const pool = kind === 'trait' ? AXIS_TRAIT_NARRATIVES : AXIS_BEHAVIOR_NARRATIVES;
  const { high, low } = pool[axis];
  const intensity = axisIntensity(score);

  if (intensity === 'high') return high;
  if (intensity === 'low') return low;
  return `${high.replace('。', '')}，同時也帶有${low.replace('。', '')}的混合表現。`;
}

function buildAxisInsights(
  derivation: PetMbtiDerivationResult,
): PetMbtiAxisInsight[] {
  return (Object.keys(PET_MBTI_AXIS_LABEL_ZH) as PetMbtiAxisKey[]).map(
    (axis) => {
      const score = derivation.axisScores[axis];
      const pole = resolveAxisPoleTraits(axis, score);

      return {
        axis,
        dimensionTitle: PET_MBTI_DIMENSION_TITLE_ZH[axis],
        poleLabel: pole.label,
        poleTraits: pole.traits,
        score,
        traitNarrative: blendAxisNarrative(axis, score, 'trait'),
        behaviorNarrative: blendAxisNarrative(axis, score, 'behavior'),
      };
    },
  );
}

function pickNotableDimensions(
  dimensions: CBarqDimensionScores,
  count: number,
): Array<{ key: CBarqDimensionKey; score: number; band: string }> {
  return (Object.keys(dimensions) as CBarqDimensionKey[])
    .map((key) => ({
      key,
      score: dimensions[key],
      band: classifyCBarqScore(dimensions[key]),
    }))
    .filter((d) => d.band !== 'moderate')
    .sort((a, b) => Math.abs(b.score - 5.5) - Math.abs(a.score - 5.5))
    .slice(0, count);
}

/**
 * 規則引擎產出 PET-MBTI 特質與行為深度敘述（僅描述寵物，非 LLM）。
 */
export function composePetMbtiNarrative(
  petName: string,
  derivation: PetMbtiDerivationResult,
  dimensions: CBarqDimensionScores,
  radar?: RadarDimensions | null,
): PetMbtiDeepNarrative {
  const profile = getPetMbtiProfile(derivation.mbtiType);
  const matrixRef = getPetMbtiMatrixSummary(derivation.mbtiType);
  const axisInsights = buildAxisInsights(derivation);
  const notable = pickNotableDimensions(dimensions, 3);

  const traitKeywords = matrixRef?.traitKeywordsZh ?? [];
  const matrixSummary =
    matrixRef?.matrixSummaryZh ??
    `${petName} 展現 ${derivation.mbtiType} 類型的穩定行為特質。`;

  const tribeIntro = profile
    ? `${petName} 屬於「${profile.tribeLabelZh}」中的 ${derivation.mbtiType}「${profile.titleZh}」。`
    : `${petName} 的 PET-MBTI 類型為 ${derivation.mbtiType}。`;

  const deepTraits =
    profile?.deepTraitsZh ?? profile?.behavioralTraitsZh ?? '展現穩定的個體氣質。';

  const axisSummary = axisInsights
    .map(
      (a) =>
        `${a.dimensionTitle}傾向 ${a.poleLabel}（${a.score}/10）：${a.poleTraits.slice(0, 2).join('、')}`,
    )
    .join('；');

  const personalityParagraph =
    `${matrixSummary} ` +
    `${tribeIntro}${deepTraits} ` +
    `四軸輪廓：${axisSummary}。` +
    `此分析僅描述寵物行為特質，不涉及飼主性格評價。`;

  const typicalBehaviors = profile?.typicalBehaviorsZh ?? [];
  const behaviorBullets =
    typicalBehaviors.length > 0
      ? typicalBehaviors.join('；')
      : axisInsights.map((a) => a.behaviorNarrative).join(' ');

  const dimensionNotes =
    notable.length > 0
      ? `測驗中較突出的面向包括：${notable
          .map(
            (d) =>
              `${C_BARQ_DIMENSION_LABEL_ZH[d.key]}（${d.score}/10，${d.band === 'elevated' ? '偏高' : '偏低'}）`,
          )
          .join('、')}。`
      : '';

  const behaviorParagraph = `${petName} 的日常行為表現：${behaviorBullets}${dimensionNotes ? ` ${dimensionNotes}` : ''}`;

  const socialParagraph = profile
    ? `社交互動方面，${profile.socialVoiceZh} 實際行為上，${axisInsights.find((a) => a.axis === 'EI')?.behaviorNarrative ?? '對社交刺激反應適中。'}`
    : `${petName} 的社交模式需搭配持續觀察紀錄。`;

  const careTips = profile?.careTipsZh ?? [];
  const radarNote =
    radar && radar.anxiety >= 7
      ? '焦慮軸偏高時，建議建立可預測的離家儀式與安全窩點。'
      : radar && radar.energy >= 7
        ? '活力軸偏高時，請確保充足運動與嗅聞心智刺激，避免無聊引發破壞。'
        : '';

  const careParagraph =
    careTips.length > 0
      ? `照護建議：${careTips.join(' ')}${radarNote ? ` ${radarNote}` : ''}`
      : `照護建議：依測驗結果持續紀錄日常行為變化，必要時諮詢行為獸醫。${radarNote}`;

  const traitDetailBody =
    `${tribeIntro}${deepTraits} ` +
    `四軸輪廓：${axisSummary}。` +
    `此分析僅描述寵物行為特質，不涉及飼主性格評價。`;

  const streamingSections: PetMbtiStreamingSection[] = [
    { heading: '類型總覽', body: matrixSummary },
    { heading: '特質深度解析', body: traitDetailBody },
    { heading: '日常行為表現', body: behaviorParagraph },
    { heading: '社交互動模式', body: socialParagraph },
    {
      heading: '照護建議',
      body: careParagraph.replace(/^照護建議：/, ''),
    },
  ];

  const streamingText = streamingSections
    .map((s) => `${s.heading}\n${s.body}`)
    .join('\n\n');

  return {
    traitKeywords,
    matrixSummary,
    personalityParagraph,
    behaviorParagraph,
    socialParagraph,
    careParagraph,
    axisInsights,
    streamingSections,
    streamingText,
  };
}
