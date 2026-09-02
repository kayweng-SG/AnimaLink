import { describe, expect, it } from 'vitest';
import { apiFail, apiOk, fromStatusResult } from '@/types/api';

describe('ApiResponse helpers', () => {
  it('apiOk wraps data', () => {
    const res = apiOk({ id: '1' });
    expect(res.success).toBe(true);
    expect(res.data).toEqual({ id: '1' });
    expect(res.error).toBeNull();
  });

  it('apiFail returns Chinese-friendly error', () => {
    const res = apiFail('無法讀取分享內容', 404);
    expect(res.success).toBe(false);
    expect(res.data).toBeNull();
    expect(res.error?.code).toBe(404);
    expect(res.error?.message).toBe('無法讀取分享內容');
  });

  it('fromStatusResult maps ok rpc payload', () => {
    const res = fromStatusResult({
      status: 'ok',
      message: 'done',
      pet_id: 'p1',
    });
    expect(res.success).toBe(true);
    expect(res.data).toMatchObject({ pet_id: 'p1' });
  });
});
