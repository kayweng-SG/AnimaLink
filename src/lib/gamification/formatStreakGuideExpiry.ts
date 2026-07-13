export function formatStreakGuideExpiry(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const expires = new Date(iso);
  if (Number.isNaN(expires.getTime())) return null;
  return expires.toLocaleString('zh-TW', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function isStreakGuideActive(
  unlocked: boolean,
  expiresAt: string | null | undefined,
): boolean {
  if (!unlocked || !expiresAt) return false;
  const expires = new Date(expiresAt);
  return !Number.isNaN(expires.getTime()) && expires.getTime() > Date.now();
}
