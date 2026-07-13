export type LifeStage = 'PUPPY' | 'ADULT' | 'SENIOR';

const PUPPY_MAX_MONTHS = 12;
const SENIOR_MIN_YEARS = 7;

/** 由出生日期推算生命階段（傳統規則，可單元測試） */
export function computeLifeStage(
  birthDate: string | null | undefined,
  referenceDate: Date = new Date(),
): LifeStage {
  if (!birthDate) return 'ADULT';

  const birth = new Date(birthDate);
  if (Number.isNaN(birth.getTime())) return 'ADULT';

  const ageMonths =
    (referenceDate.getFullYear() - birth.getFullYear()) * 12 +
    (referenceDate.getMonth() - birth.getMonth());

  if (ageMonths < PUPPY_MAX_MONTHS) return 'PUPPY';
  if (ageMonths >= SENIOR_MIN_YEARS * 12) return 'SENIOR';
  return 'ADULT';
}
