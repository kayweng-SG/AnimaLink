/** 將 ISO 時間轉為本地日期鍵 YYYY-MM-DD */
export function toLocalDateKey(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function addDaysToKey(key: string, delta: number): string {
  const d = parseDateKey(key);
  d.setDate(d.getDate() + delta);
  return toLocalDateKey(d);
}

/**
 * 計算連續打卡天數（今日或昨日有紀錄為起點）。
 */
export function computeStreak(
  recordTimes: string[],
  referenceDate: Date = new Date(),
): number {
  if (recordTimes.length === 0) return 0;

  const activeDays = new Set(recordTimes.map((t) => toLocalDateKey(t)));
  const todayKey = toLocalDateKey(referenceDate);
  const yesterdayKey = addDaysToKey(todayKey, -1);

  let startKey: string | null = null;
  if (activeDays.has(todayKey)) {
    startKey = todayKey;
  } else if (activeDays.has(yesterdayKey)) {
    startKey = yesterdayKey;
  } else {
    return 0;
  }

  let streak = 0;
  let cursor = startKey;
  while (activeDays.has(cursor)) {
    streak += 1;
    cursor = addDaysToKey(cursor, -1);
  }

  return streak;
}
