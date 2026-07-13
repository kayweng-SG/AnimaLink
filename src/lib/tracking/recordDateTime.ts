const MAX_FUTURE_MS = 5 * 60 * 1000;
const MAX_PAST_MS = 90 * 24 * 60 * 60 * 1000;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/** 供 `<input type="datetime-local" />` 使用的本地時間字串 */
export function toDateTimeLocalValue(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function parseDateTimeLocalValue(value: string): Date {
  return new Date(value);
}

export function validateRecordDateTimeLocal(value: string): string | null {
  if (!value.trim()) return '請選擇紀錄時間';

  const parsed = parseDateTimeLocalValue(value);
  if (Number.isNaN(parsed.getTime())) return '紀錄時間格式不正確';

  const now = Date.now();
  if (parsed.getTime() > now + MAX_FUTURE_MS) {
    return '紀錄時間不能晚於現在';
  }
  if (parsed.getTime() < now - MAX_PAST_MS) {
    return '紀錄時間過久，請確認是否正確';
  }

  return null;
}

export function formatRecordTimeDisplay(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('zh-TW', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}
