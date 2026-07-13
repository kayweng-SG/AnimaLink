import type { PetMbtiAxisKey } from '@/data/petMbtiMatrix';

/**
 * PET-MBTI 四軸參考定義（對齊 16 型人格矩陣圖，語意鎖定於寵物行為）。
 */
export const PET_MBTI_DIMENSION_TITLE_ZH: Record<PetMbtiAxisKey, string> = {
  EI: '活力來源',
  SN: '探索方式',
  TF: '依戀模式',
  JP: '適應風格',
};

export type PetMbtiAxisPoleTraits = {
  label: string;
  traits: string[];
};

export const PET_MBTI_AXIS_POLE_TRAITS_ZH: Record<
  PetMbtiAxisKey,
  { high: PetMbtiAxisPoleTraits; low: PetMbtiAxisPoleTraits }
> = {
  EI: {
    high: {
      label: 'E 外向奔放',
      traits: [
        '活力外顯、反應熱烈',
        '偏好快節奏互動與戶外刺激',
        '訪客與陌生犬較願主動接近',
        '喜歡成為關注焦點',
      ],
    },
    low: {
      label: 'I 內向謹慎',
      traits: [
        '性格矜持、注重安全感',
        '偏好慢節奏與熟悉環境',
        '需要時間觀察後才放鬆',
        '先評估再行動，較少主動社交',
      ],
    },
  },
  SN: {
    high: {
      label: 'S 服從常規',
      traits: [
        '聚焦當下與具體指令',
        '留意實際情境與細節',
        '偏好可預測的作息與規則',
        '訓練回應穩定、步驟明確',
      ],
    },
    low: {
      label: 'N 好奇探索',
      traits: [
        '想像力與嗅聞驅動強',
        '注重環境整體與新奇關聯',
        '喜歡抽象式遊戲（尋寶、解謎）',
        '散步易因新刺激分心',
      ],
    },
  },
  TF: {
    high: {
      label: 'F 情感共鳴',
      traits: [
        '依戀與情緒連結導向',
        '對飼主心情變化敏感',
        '重視肢體接觸與陪伴',
        '被忽略時易焦慮或討關注',
      ],
    },
    low: {
      label: 'T 理智獨立',
      traits: [
        '邏輯與自主性導向',
        '較客觀評估是否配合',
        '重視公平一致的規則',
        '被評價為冷靜、有距離感',
      ],
    },
  },
  JP: {
    high: {
      label: 'J 領地紀律',
      traits: [
        '偏好有規劃、有條理',
        '尊重固定作息與領地界線',
        '對陌生刺激先警戒再行動',
        '渴望可預測的下一步',
      ],
    },
    low: {
      label: 'P 隨性彈性',
      traits: [
        '保持選項開放、適應力佳',
        '對規則與變動較有弹性',
        '即興、隨遇而安',
        '喜歡突發新奇與環境變化',
      ],
    },
  },
};

export function resolveAxisPoleTraits(
  axis: PetMbtiAxisKey,
  score: number,
  midpoint = 6,
): PetMbtiAxisPoleTraits {
  const poles = PET_MBTI_AXIS_POLE_TRAITS_ZH[axis];
  return score >= midpoint ? poles.high : poles.low;
}
