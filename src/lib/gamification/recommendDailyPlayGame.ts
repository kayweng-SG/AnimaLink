import type { PetMbtiTypeCode } from '@/data/petMbtiMatrix';
import { isPetMbtiTypeCode } from '@/data/petMbtiMatrix';

export type DailyPlayRecommendation = {
  title: string;
  emoji: string;
  durationMin: number;
  description: string;
  whyToday: string;
};

const HIGH_ENERGY_TYPES = new Set<PetMbtiTypeCode>([
  'ESTP',
  'ESFP',
  'ENTP',
  'ENFP',
  'ESTJ',
  'ENTJ',
]);

const CALM_TYPES = new Set<PetMbtiTypeCode>([
  'ISFP',
  'ISFJ',
  'INFP',
  'ISTJ',
]);

const GAMES = {
  sniffTreasure: {
    title: '嗅聞尋寶',
    emoji: '👃',
    durationMin: 10,
    description: '在家藏 5–8 顆零食，引導牠用鼻子逐一找出。',
  },
  tugPlay: {
    title: '拔河釋放',
    emoji: '🪢',
    durationMin: 8,
    description: '短次數拔河搭配「放下」指令，釋放精力又練紀律。',
  },
  calmMat: {
    title: '冷靜墊訓練',
    emoji: '🧘',
    durationMin: 12,
    description: '在墊上放嗅聞墊或舔食盤，練習安靜待著 5 分鐘。',
  },
  gentleTouch: {
    title: '溫柔撫摸儀式',
    emoji: '🤲',
    durationMin: 10,
    description: '輕撫下巴與胸前，搭配低聲調語氣，建立安全感。',
  },
  puzzleFeeder: {
    title: '益智慢食',
    emoji: '🧩',
    durationMin: 15,
    description: '用益智餵食器或紙箱尋寶，讓大腦代替爆衝。',
  },
  parallelWalk: {
    title: '平行散步',
    emoji: '🦮',
    durationMin: 20,
    description: '固定路線慢速散步，允許充分嗅聞，不強迫社交。',
  },
} as const;

/**
 * 依 PET-MBTI 與今日打卡狀態推薦正向增強遊戲（規則引擎，非 LLM）。
 */
export function recommendDailyPlayGame(input: {
  mbtiType: string | null | undefined;
  todayPhysioScore: number | null;
  todayEmotionScore: number | null;
  completedSubCategories: string[];
}): DailyPlayRecommendation {
  const { mbtiType, todayPhysioScore, todayEmotionScore, completedSubCategories } =
    input;

  const code = mbtiType && isPetMbtiTypeCode(mbtiType) ? mbtiType : null;
  const lowMood = todayEmotionScore != null && todayEmotionScore < 3;
  const lowActivity = todayPhysioScore != null && todayPhysioScore < 3;
  const missingWalk = !completedSubCategories.includes('WALK');
  const missingPlay = !completedSubCategories.includes('PLAY');

  if (lowMood) {
    return {
      ...GAMES.calmMat,
      whyToday: '今日情緒偏低，優先安排低刺激、可預測的安撫活動。',
    };
  }

  if (lowActivity || missingWalk) {
    return {
      ...GAMES.parallelWalk,
      whyToday: missingWalk
        ? '今日尚未散步打卡，建議先補一輪嗅聞優先的戶外活動。'
        : '活動量偏低，適合用結構化散步提升活力。',
    };
  }

  if (code && HIGH_ENERGY_TYPES.has(code)) {
    return {
      ...(missingPlay ? GAMES.tugPlay : GAMES.sniffTreasure),
      whyToday: `PET-MBTI ${code} 精力旺盛，需要身體與心智雙重釋放。`,
    };
  }

  if (code && CALM_TYPES.has(code)) {
    return {
      ...GAMES.gentleTouch,
      whyToday: `PET-MBTI ${code} 偏好溫和互動，低壓陪伴比高強度遊戲更適合。`,
    };
  }

  return {
    ...GAMES.puzzleFeeder,
    whyToday: '依今日紀錄，益智慢食能平衡活力與情緒，避免無聊破壞。',
  };
}
