import type { PetMbtiTypeCode } from '@/data/petMbtiMatrix';

/**
 * 16 型矩陣特質關鍵詞與總結句（對齊 MBTI 人格矩陣參考圖，語意鎖定於寵物）。
 */
export type PetMbtiMatrixSummary = {
  traitKeywordsZh: string[];
  matrixSummaryZh: string;
};

export const PET_MBTI_MATRIX_SUMMARIES: Record<
  PetMbtiTypeCode,
  PetMbtiMatrixSummary
> = {
  ISTJ: {
    traitKeywordsZh: [
      '可靠',
      '善分析',
      '內斂',
      '務實',
      '有條理',
      '盡責',
      '本分',
      '實用判斷',
    ],
    matrixSummaryZh:
      '誠實可靠的守護者：善於分析、內斂務實、有條理且盡責，擅長在熟悉環境中提供穩定陪伴與實用判斷。',
  },
  ISFJ: {
    traitKeywordsZh: [
      '溫暖',
      '善解人意',
      '溫柔',
      '負責',
      '務實',
      '忠誠',
      '樂於協助',
      '安靜守護',
    ],
    matrixSummaryZh:
      '溫柔專注的守護者：溫暖忠誠、務實可靠，樂於提供安靜陪伴與實際協助，是家庭中的安定力量。',
  },
  INFJ: {
    traitKeywordsZh: [
      '理想',
      '有條理',
      '善洞察',
      '可靠',
      '同情心',
      '溫和',
      '求和諧',
      '喜心智刺激',
    ],
    matrixSummaryZh:
      '理想且善洞察的夥伴：有條理、富同情心，追求和諧並對飼主情緒與環境變化高度敏感。',
  },
  INTJ: {
    traitKeywordsZh: [
      '創新',
      '獨立',
      '策略',
      '邏輯',
      '有組織',
      '遠見',
      '自主',
      '求進步',
    ],
    matrixSummaryZh:
      '創新獨立的戰略家：邏輯清晰、自主性高，擅長獨立解決問題並以長遠方式探索環境。',
  },
  ISTP: {
    traitKeywordsZh: [
      '行動導向',
      '邏輯',
      '善分析',
      '冷靜',
      '內斂',
      '獨立',
      '愛冒險',
      '擅實務',
    ],
    matrixSummaryZh:
      '冷靜的行動派：邏輯務實、獨立內斂，喜歡動手探索與解決具體問題，對過度干擾耐受度低。',
  },
  ISFP: {
    traitKeywordsZh: [
      '溫柔',
      '敏感',
      '樂於親近',
      '靈活',
      '務實',
      '營造舒適',
      '隨和',
      '低衝突',
    ],
    matrixSummaryZh:
      '溫柔敏感的陪伴者：靈活務實、隨和隨性，致力於營造安穩舒適的休息與相處空間。',
  },
  INFP: {
    traitKeywordsZh: [
      '敏感',
      '理想',
      '用心',
      '依戀',
      '忠誠',
      '重安全感',
      '追可能性',
      '需鼓勵',
    ],
    matrixSummaryZh:
      '敏感理想的追尋者：忠誠依戀、注重內在安全感，需要溫柔鼓勵以累積對世界的信心。',
  },
  INTP: {
    traitKeywordsZh: [
      '聰慧',
      '邏輯',
      '安靜',
      '內斂',
      '靈活',
      '富想像',
      '愛解題',
      '難預測',
    ],
    matrixSummaryZh:
      '安靜的思想家：聰慧內斂、富有想像力，沉迷觀察與探索，行為節奏有時難以預測。',
  },
  ESTP: {
    traitKeywordsZh: [
      '外向',
      '務實',
      '行動派',
      '好奇',
      '多才',
      '即興',
      '解問題',
      '學得快',
    ],
    matrixSummaryZh:
      '外向的行動者：好奇多才、學習快，以實際行動回應環境，精力旺盛且偏好即興探索。',
  },
  ESFP: {
    traitKeywordsZh: [
      '有趣',
      '熱情',
      '友善',
      '即興',
      '機智',
      '靈活',
      '審美好',
      '樂於討喜',
    ],
    matrixSummaryZh:
      '熱情的開心果：友善即興、靈活機智，喜歡成為焦點並以實際互動帶動周遭氣氛。',
  },
  ENFP: {
    traitKeywordsZh: [
      '熱情',
      '創意',
      '隨和',
      '樂觀',
      '多才',
      '重探索',
      '嘗試新事物',
      '易分心',
    ],
    matrixSummaryZh:
      '熱情創意的探險家：樂觀隨和、多才好奇，對新事物充滿興趣，散步與訓練時易因探索而分心。',
  },
  ENTP: {
    traitKeywordsZh: [
      '高創意',
      '熱情',
      '策略',
      '機智',
      '好奇',
      '多才',
      '喜挑戰',
      '重變化',
    ],
    matrixSummaryZh:
      '創意十足的發明家：機智好奇、樂於挑戰規則，擅長發現環境破綻並嘗試新玩法。',
  },
  ESTJ: {
    traitKeywordsZh: [
      '高效',
      '外向',
      '善分析',
      '有條理',
      '可靠',
      '務實',
      '領地領導',
      '按部就班',
    ],
    matrixSummaryZh:
      '高效的領地管理者：外向有條理、務實可靠，偏好掌控節奏、按部就班完成守護與日常任務。',
  },
  ESFJ: {
    traitKeywordsZh: [
      '友善',
      '外向',
      '可靠',
      '認真',
      '有條理',
      '務實',
      '取悅他人',
      '主動',
    ],
    matrixSummaryZh:
      '熱情的公關大使：外向可靠、認真有條理，積極取悅他人並維持家庭與社交場合的和諧。',
  },
  ENFJ: {
    traitKeywordsZh: [
      '善解人意',
      '熱情',
      '理想',
      '有條理',
      '耐心',
      '負責',
      '主動溝通',
      '重情感',
    ],
    matrixSummaryZh:
      '暖心的治癒犬：善解人意、熱情負責，主動建立情感連結，對家庭成員情緒高度共感。',
  },
  ENTJ: {
    traitKeywordsZh: [
      '戰略',
      '邏輯',
      '高效',
      '外向',
      '自信',
      '獨立',
      '領導',
      '長遠規劃',
    ],
    matrixSummaryZh:
      '自信的領袖：戰略高效、外向獨立，善於掌控環境與社交場合，展現明顯的領導氣場。',
  },
};

export function getPetMbtiMatrixSummary(
  code: string | null | undefined,
): PetMbtiMatrixSummary | null {
  if (!code) return null;
  return PET_MBTI_MATRIX_SUMMARIES[code as PetMbtiTypeCode] ?? null;
}
