import { describe, expect, it } from 'vitest';
import {
  RAG_MAX_USER_MESSAGE_CHARS,
  validateRagUserMessage,
  isValidUuid,
} from '../shared/ragLimits';

describe('ragLimits', () => {
  it('rejects empty messages', () => {
    expect(validateRagUserMessage('   ')).toBe('請輸入問題');
  });

  it('rejects messages over the char cap', () => {
    const long = 'a'.repeat(RAG_MAX_USER_MESSAGE_CHARS + 1);
    expect(validateRagUserMessage(long)).toContain('問題過長');
  });

  it('accepts valid messages', () => {
    expect(validateRagUserMessage('狗狗最近不愛散步')).toBeNull();
  });

  it('validates uuid format', () => {
    expect(isValidUuid('not-a-uuid')).toBe(false);
    expect(isValidUuid('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
  });
});
