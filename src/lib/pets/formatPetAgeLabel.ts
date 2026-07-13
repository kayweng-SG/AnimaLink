/**
 * 將出生日期轉為儀表板顯示用年齡標籤，例如「（3歲）」「（8個月）」。
 * 無有效出生日期時回傳空字串。
 */
export function formatPetAgeLabel(
  birthDate: string | null | undefined,
  referenceDate: Date = new Date(),
): string {
  if (!birthDate) return '';

  const birth = new Date(birthDate);
  if (Number.isNaN(birth.getTime())) return '';

  let months =
    (referenceDate.getFullYear() - birth.getFullYear()) * 12 +
    (referenceDate.getMonth() - birth.getMonth());

  if (referenceDate.getDate() < birth.getDate()) {
    months -= 1;
  }

  if (months < 0) return '';

  if (months < 12) {
    if (months <= 0) return '（未滿1個月）';
    return `（${months}個月）`;
  }

  const years = Math.floor(months / 12);
  return `（${years}歲）`;
}
