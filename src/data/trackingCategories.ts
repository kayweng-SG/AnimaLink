/** 今日打卡待辦項目（Phase 1） */
export type TrackingSubCategory = 'WAKE' | 'POOP' | 'WALK' | 'PLAY' | 'MOOD';

export type DailyTrackingItem = {
  subCategory: TrackingSubCategory;
  label: string;
  icon: string;
  path: string;
};

export const DAILY_TRACKING_ITEMS: DailyTrackingItem[] = [
  { subCategory: 'WAKE', label: '起床精神', icon: '🌅', path: '/track/wake' },
  { subCategory: 'POOP', label: '便便紀錄', icon: '💩', path: '/track/poop' },
  { subCategory: 'WALK', label: '散步紀錄', icon: '🦮', path: '/track/walk' },
  { subCategory: 'PLAY', label: '遊戲釋放', icon: '🎾', path: '/track/play' },
  { subCategory: 'MOOD', label: '今日心情', icon: '😊', path: '/track/mood' },
];

export const TRACKING_SUB_CATEGORY_LABELS: Record<string, string> = {
  WAKE: '起床精神',
  POOP: '便便紀錄',
  WALK: '散步紀錄',
  PLAY: '遊戲釋放',
  MOOD: '今日心情',
};

export const TRACKING_SUB_CATEGORY_ICONS: Record<string, string> = {
  WAKE: '🌅',
  POOP: '💩',
  WALK: '🦮',
  PLAY: '🎾',
  MOOD: '😊',
};
