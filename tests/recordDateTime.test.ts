import { describe, expect, it } from 'vitest';
import {
  formatRecordTimeDisplay,
  parseDateTimeLocalValue,
  toDateTimeLocalValue,
  validateRecordDateTimeLocal,
} from '@/lib/tracking/recordDateTime';

describe('recordDateTime', () => {
  it('round-trips datetime-local values', () => {
    const date = new Date(2026, 6, 6, 15, 30, 0);
    const local = toDateTimeLocalValue(date);
    expect(local).toBe('2026-07-06T15:30');
    expect(parseDateTimeLocalValue(local).getHours()).toBe(15);
    expect(parseDateTimeLocalValue(local).getMinutes()).toBe(30);
  });

  it('rejects future times beyond grace window', () => {
    const future = new Date(Date.now() + 60 * 60 * 1000);
    const error = validateRecordDateTimeLocal(toDateTimeLocalValue(future));
    expect(error).toContain('不能晚於現在');
  });

  it('formats display time', () => {
    const text = formatRecordTimeDisplay('2026-07-06T07:30:00.000Z');
    expect(text).not.toBe('—');
  });
});
