/**
 * C-BARQ 精簡問卷題庫（傳統加權計分，不使用 AI）。
 * 資料庫欄位採 snake_case 縮寫；程式內 dimension 使用語意化 key。
 */

export type CBarqDimensionKey =
  | 'stranger_directed_aggression'
  | 'owner_directed_aggression'
  | 'dog_directed_aggression'
  | 'dog_fear'
  | 'separation_related_problems'
  | 'excitability'
  | 'attachment_attention_seeking';

/** 對應 Supabase pet_mbti_assessments 欄位名稱 */
export const C_BARQ_DB_COLUMN: Record<CBarqDimensionKey, string> = {
  stranger_directed_aggression: 'strangeraggr',
  owner_directed_aggression: 'owneraggr',
  dog_directed_aggression: 'dogaggr',
  dog_fear: 'dogfear',
  separation_related_problems: 'sepprobs',
  excitability: 'excitability',
  attachment_attention_seeking: 'attachatten',
};

export type CBarqOption = {
  label: string;
  /** C-BARQ 典型 Likert 0–4（整數） */
  value: number;
};

export type CBarqQuestion = {
  id: string;
  text: string;
  dimension: CBarqDimensionKey | null;
  /** 整數權重，≥ 1 */
  weight: number;
  options: CBarqOption[];
  isIntro?: boolean;
};

export const C_BARQ_QUESTIONS: CBarqQuestion[] = [
  {
    id: 'intro',
    text: '哈囉！我是 AnimaLink 的寵物行為顧問 👨‍⚕️。準備好為你的毛孩建立 C-BARQ 行為常模了嗎？',
    dimension: null,
    weight: 0,
    isIntro: true,
    options: [{ label: '準備好了，開始吧！', value: 0 }],
  },
  {
    id: 'q_stranger_aggr',
    text: '當家裡門鈴突然響起時，牠對陌生人的反應較接近？🛸',
    dimension: 'stranger_directed_aggression',
    weight: 2,
    options: [
      { label: '🧘 幾乎無反應', value: 0 },
      { label: '👀 稍微警戒', value: 1 },
      { label: '🗣️ 吠叫示警', value: 3 },
      { label: '🚨 激烈攻擊傾向', value: 4 },
    ],
  },
  {
    id: 'q_dog_fear',
    text: '當不認識的狗靠近時，牠通常會？',
    dimension: 'dog_fear',
    weight: 2,
    options: [
      { label: '🙂 主動打招呼', value: 0 },
      { label: '😐 保持距離觀察', value: 1 },
      { label: '💨 迴避或躲開', value: 3 },
      { label: '😰 恐慌或僵住', value: 4 },
    ],
  },
  {
    id: 'q_owner_aggr',
    text: '當你試圖拿走牠正在啃的骨頭時，牠會？',
    dimension: 'owner_directed_aggression',
    weight: 1,
    options: [
      { label: '🥰 輕鬆鬆口', value: 0 },
      { label: '🙂 不太情願但配合', value: 1 },
      { label: '😠 低吼或齜牙', value: 3 },
      { label: '⚠️ 強烈護食攻擊', value: 4 },
    ],
  },
  {
    id: 'q_dog_aggr',
    text: '在狗公園若被其他狗碰撞，牠較可能？',
    dimension: 'dog_directed_aggression',
    weight: 1,
    options: [
      { label: '🤝 繼續玩耍', value: 0 },
      { label: '🛑 短暫停頓後離開', value: 1 },
      { label: '🗣️ 大聲吠叫', value: 3 },
      { label: '💥 發生打鬥', value: 4 },
    ],
  },
  {
    id: 'q_separation',
    text: '你離家後，牠獨處時最常出現？',
    dimension: 'separation_related_problems',
    weight: 2,
    options: [
      { label: '😴 安靜休息', value: 0 },
      { label: '👀 偶爾張望', value: 1 },
      { label: '📢 持續吠叫', value: 3 },
      { label: '🚪 破壞或逃離', value: 4 },
    ],
  },
  {
    id: 'q_excitability',
    text: '日常活動中，牠的能量表現較像？🔋',
    dimension: 'excitability',
    weight: 2,
    options: [
      { label: '🥔 低能量', value: 0 },
      { label: '🚶 適中', value: 1 },
      { label: '🎾 偏高', value: 3 },
      { label: '⚡ 極度亢奮', value: 4 },
    ],
  },
  {
    id: 'q_attachment',
    text: '當你回家時，牠的黏人程度？',
    dimension: 'attachment_attention_seeking',
    weight: 1,
    options: [
      { label: '🙂 溫和迎接', value: 0 },
      { label: '🐕 跟隨一陣子', value: 1 },
      { label: '🫂 長時間黏著', value: 3 },
      { label: '🔔 持續要求關注', value: 4 },
    ],
  },
];

export const C_BARQ_SCORING_QUESTIONS = C_BARQ_QUESTIONS.filter((q) => !q.isIntro);
