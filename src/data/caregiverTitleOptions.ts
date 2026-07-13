/** 常見主人稱謂預設選項 */
export const CAREGIVER_TITLE_PRESETS = [
  '媽媽',
  '爸爸',
  '姊姊',
  '哥哥',
  '爺爺',
  '奶奶',
  '外公',
  '外婆',
  '保母',
  '叔叔',
  '阿姨',
] as const;

export type CaregiverTitlePreset = (typeof CAREGIVER_TITLE_PRESETS)[number];
