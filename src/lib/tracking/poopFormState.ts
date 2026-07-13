import {
  POOP_AMOUNTS,
  POOP_COLORS,
  POOP_MOODS,
  POOP_SHAPES,
} from '@/data/trackingFormOptions';
import type { DailyBehaviorRecordRow } from '@/types/database';

export type PoopAmountId = (typeof POOP_AMOUNTS)[number]['id'];
export type PoopMoodId = (typeof POOP_MOODS)[number]['id'];

export type PoopFormFields = {
  shape: number | null;
  color: string | null;
  amount: PoopAmountId | null;
  mood: PoopMoodId | null;
};

export const EMPTY_POOP_FORM: PoopFormFields = {
  shape: null,
  color: null,
  amount: null,
  mood: null,
};

export function numericToPoopAmountId(
  value: number | null | undefined,
): PoopAmountId | null {
  if (value == null || !Number.isFinite(value)) return null;
  const match = POOP_AMOUNTS.find((a) => a.value === value);
  if (match) return match.id;
  if (value <= 1) return 'S';
  if (value >= 3) return 'L';
  return 'M';
}

export function poopAmountIdToNumeric(amount: PoopAmountId): number {
  return POOP_AMOUNTS.find((a) => a.id === amount)?.value ?? 2;
}

const LEGACY_POOP_MOOD_IDS: Record<string, PoopMoodId> = {
  easy: 'smooth',
  normal: 'brewing',
  mild_strain: 'brewing',
  straining: 'constipation',
  urgent: 'tenesmus',
};

export function parsePoopMoodId(
  value: string | null | undefined,
): PoopMoodId | null {
  if (!value) return null;
  if (POOP_MOODS.some((m) => m.id === value)) return value as PoopMoodId;
  return LEGACY_POOP_MOOD_IDS[value] ?? null;
}

export function parsePoopColorId(
  value: string | null | undefined,
): string | null {
  if (!value) return null;
  return POOP_COLORS.some((c) => c.id === value) ? value : null;
}

export function parsePoopShapeId(
  value: number | null | undefined,
): number | null {
  if (value == null || !Number.isFinite(value)) return null;
  const numeric = Number(value);
  return POOP_SHAPES.some((s) => s.id === numeric) ? numeric : null;
}

export function poopFormFromRecord(
  record: Pick<
    DailyBehaviorRecordRow,
    'value_rating' | 'value_numeric' | 'visual_tag' | 'emotion_tag'
  >,
): PoopFormFields {
  return {
    shape: parsePoopShapeId(record.value_rating),
    color: parsePoopColorId(record.visual_tag),
    amount: numericToPoopAmountId(record.value_numeric),
    mood: parsePoopMoodId(record.emotion_tag),
  };
}

export function getPoopMissingFieldLabels(fields: PoopFormFields): string[] {
  const missing: string[] = [];
  if (fields.shape == null) missing.push('形狀');
  if (fields.color == null) missing.push('顏色');
  if (fields.amount == null) missing.push('份量');
  if (fields.mood == null) missing.push('排便狀態');
  return missing;
}

export function isPoopFormComplete(fields: PoopFormFields): boolean {
  return getPoopMissingFieldLabels(fields).length === 0;
}
