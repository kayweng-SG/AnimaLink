import { describe, expect, it } from 'vitest';

const RAG_RESUME_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

function shouldResumeConversation(createDate: string | null, now = Date.now()): boolean {
  if (!createDate) return false;
  const age = now - new Date(createDate).getTime();
  return age >= 0 && age <= RAG_RESUME_WINDOW_MS;
}

describe('RAG conversation resume window', () => {
  it('resumes conversations within seven days', () => {
    const recent = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
    expect(shouldResumeConversation(recent)).toBe(true);
  });

  it('does not resume conversations older than seven days', () => {
    const old = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString();
    expect(shouldResumeConversation(old)).toBe(false);
  });
});
