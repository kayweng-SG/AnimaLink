/** 散步／遊戲地點預設（後續可對接寵物地圖 POI） */

export type CheckInLocationPreset = {
  id: string;
  icon: string;
  label: string;
};

export const WALK_LOCATION_PRESETS: CheckInLocationPreset[] = [
  { id: 'home', icon: '🏠', label: '家附近' },
  { id: 'neighborhood', icon: '🏘️', label: '社區街道' },
  { id: 'park', icon: '🌳', label: '公園' },
  { id: 'riverside', icon: '🌊', label: '河濱步道' },
  { id: 'pet_store', icon: '🏪', label: '寵物店外' },
  { id: 'training', icon: '🎯', label: '訓練場' },
  { id: 'custom', icon: '✏️', label: '自訂地點' },
];

export const PLAY_LOCATION_PRESETS: CheckInLocationPreset[] = [
  { id: 'home', icon: '🏠', label: '家裡' },
  { id: 'indoor', icon: '🏢', label: '室內空間' },
  { id: 'park', icon: '🌳', label: '公園' },
  { id: 'pet_cafe', icon: '☕', label: '寵物友善咖啡' },
  { id: 'training', icon: '🎯', label: '訓練場' },
  { id: 'custom', icon: '✏️', label: '自訂地點' },
];

export function getLocationPresetLabel(
  presets: CheckInLocationPreset[],
  id: string,
): string | undefined {
  return presets.find((preset) => preset.id === id)?.label;
}
