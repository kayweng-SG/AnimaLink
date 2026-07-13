/** 將時間截斷至本地小時起點（ISO UTC） */
export function toRecordHourIso(date: Date = new Date()): string {
  const d = new Date(date);
  d.setMinutes(0, 0, 0);
  return d.toISOString();
}

/** 本地日期鍵 YYYY-MM-DD */
export function toRecordDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** sub_category → metric_key（蛇形、小寫） */
export function toMetricKey(subCategory: string): string {
  return subCategory.trim().toLowerCase();
}
