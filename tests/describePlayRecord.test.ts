import { describe, expect, it } from 'vitest';
import { describePlayRecord } from '@/lib/tracking/describePlayRecord';

describe('describePlayRecord', () => {
  it('describes duration, intensity, and release for new play records', () => {
    const text = describePlayRecord({
      value_numeric: 20,
      value_rating: 4,
      emotion_tag: 'release:5',
    });
    expect(text).toContain('20 分鐘');
    expect(text).toContain('激烈：很激烈');
    expect(text).toContain('釋放：超嗨');
  });

  it('falls back to legacy release-only records', () => {
    const text = describePlayRecord({
      value_numeric: null,
      value_rating: 3,
      emotion_tag: null,
    });
    expect(text).toBe('釋放：不錯');
  });
});
