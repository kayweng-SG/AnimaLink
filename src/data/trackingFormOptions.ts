/** 打卡表單選項常數 */

export const POOP_SHAPES = [
  { id: 1, icon: '🪨', label: '顆粒' },
  { id: 2, icon: '🌭', label: '裂紋條' },
  { id: 3, icon: '🍌', label: '香蕉狀' },
  { id: 4, icon: '🍮', label: '泥狀' },
  { id: 5, icon: '💧', label: '水狀' },
] as const;

export const POOP_COLORS = [
  { id: 'brown', className: 'bg-[#654321]', label: '棕色' },
  { id: 'yellow', className: 'bg-[#D4AF37]', label: '黃色' },
  { id: 'black', className: 'bg-[#1A1A1A]', label: '黑色' },
  { id: 'red', className: 'bg-[#8B0000]', label: '帶血' },
] as const;

export const POOP_AMOUNTS = [
  { id: 'S', label: '少量', value: 1 },
  { id: 'M', label: '適中', value: 2 },
  { id: 'L', label: '大量', value: 3 },
] as const;

export const POOP_MOODS = [
  { id: 'smooth', icon: '😊', label: '順暢無阻', hint: '輕鬆、迅速' },
  { id: 'brewing', icon: '🙂', label: '正常醞釀', hint: '規律、需要一點時間' },
  { id: 'tenesmus', icon: '🔁', label: '欲罷不能', hint: '反覆蹲下、解不乾淨' },
  { id: 'constipation', icon: '😣', label: '費力頓挫', hint: '明顯用力、便便過硬' },
  { id: 'obstruction', icon: '🆘', label: '痛苦受阻', hint: '極度困難、哀鳴或放棄' },
] as const;

export const WALK_SOCIAL_LEVELS = [
  { id: 'solo', icon: '🚶', label: '獨自' },
  { id: 'few', icon: '👋', label: '少量社交' },
  { id: 'social', icon: '🐕', label: '積極社交' },
] as const;

export const WALK_MINUTES = { min: 5, max: 120, default: 20, step: 5 } as const;

export const PLAY_MINUTES = { min: 5, max: 90, default: 15, step: 5 } as const;

/** 遊戲互動激烈程度（1–5） */
export const PLAY_INTENSITY_LEVELS = [
  { value: 1, icon: '🌿', label: '很溫和' },
  { value: 2, icon: '🙂', label: '適中' },
  { value: 3, icon: '🎾', label: '偏激烈' },
  { value: 4, icon: '🔥', label: '很激烈' },
  { value: 5, icon: '⚡', label: '超級激烈' },
] as const;

export const PLAY_RELEASE_LEVELS = [
  { value: 1, icon: '😴', label: '很少' },
  { value: 2, icon: '🙂', label: '適中' },
  { value: 3, icon: '😄', label: '不錯' },
  { value: 4, icon: '🤩', label: '盡興' },
  { value: 5, icon: '⚡', label: '超嗨' },
] as const;

export const WAKE_ENERGY_LEVELS = [
  { value: 1, icon: '😴', label: '昏沉' },
  { value: 2, icon: '😐', label: '普通' },
  { value: 3, icon: '🙂', label: '還不錯' },
  { value: 4, icon: '😊', label: '精神' },
  { value: 5, icon: '⚡', label: '超活力' },
] as const;

export const MOOD_LEVELS = [
  { value: 1, icon: '😰', label: '緊張' },
  { value: 2, icon: '😐', label: '平淡' },
  { value: 3, icon: '🙂', label: '平穩' },
  { value: 4, icon: '😊', label: '愉快' },
  { value: 5, icon: '🥳', label: '超開心' },
] as const;

export const MOOD_CONTEXT_TAGS = [
  { id: 'thunder', icon: '⛈️', label: '打雷' },
  { id: 'bath', icon: '🛁', label: '洗澡' },
  { id: 'visitor', icon: '🚪', label: '訪客' },
  { id: 'vet', icon: '🏥', label: '看診' },
  { id: 'none', icon: '✨', label: '無特殊' },
] as const;
