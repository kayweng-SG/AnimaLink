/** Phase 1 品種下拉（Phase 2 將改接 breed_dictionary） */
export const BREED_OPTIONS = [
  { id: 'golden_retriever', label: '黃金獵犬' },
  { id: 'labrador', label: '拉布拉多' },
  { id: 'poodle', label: '貴賓犬' },
  { id: 'shih_tzu', label: '西施犬' },
  { id: 'corgi', label: '柯基犬' },
  { id: 'mixed', label: '米克斯' },
  { id: 'other', label: '其他' },
] as const;

export type BreedOptionId = (typeof BREED_OPTIONS)[number]['id'];

export function getBreedLabelById(breedId: string): string {
  return BREED_OPTIONS.find((b) => b.id === breedId)?.label ?? '其他';
}

export function getBreedIdByLabel(label: string | null | undefined): BreedOptionId | '' {
  if (!label) return '';
  const found = BREED_OPTIONS.find((b) => b.label === label);
  return found?.id ?? 'other';
}
