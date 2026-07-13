const MAX_CAREGIVER_TITLE_LENGTH = 8;

/**
 * 組合顯示用標籤，例如「黑糖的媽媽」。
 */
export function formatCaregiverTitleLabel(
  petName: string,
  caregiverTitle: string | null | undefined,
): string {
  const title = caregiverTitle?.trim();
  const name = petName.trim();
  if (!title || !name) return '';
  return `${name}的${title}`;
}

export function normalizeCaregiverTitle(
  caregiverTitle: string | null | undefined,
): string {
  return caregiverTitle?.trim() ?? '';
}

export function validateCaregiverTitle(
  caregiverTitle: string | null | undefined,
): string | null {
  const trimmed = normalizeCaregiverTitle(caregiverTitle);
  if (!trimmed) return null;
  if (trimmed.length > MAX_CAREGIVER_TITLE_LENGTH) {
    return `稱謂不可超過 ${MAX_CAREGIVER_TITLE_LENGTH} 字`;
  }
  return null;
}
