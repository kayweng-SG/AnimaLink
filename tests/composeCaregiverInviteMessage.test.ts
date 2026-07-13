import { describe, expect, it } from 'vitest';
import { composeCaregiverInviteMessage } from '@/lib/pets/composeCaregiverInviteMessage';

describe('composeCaregiverInviteMessage', () => {
  it('includes pet name, masked inviter, link and steps', () => {
    const message = composeCaregiverInviteMessage({
      petName: 'Mega',
      inviterEmail: 'owner@example.com',
      inviteUrl: 'https://app.test/invite/abc123',
      expiresAt: '2026-07-10T12:00:00.000Z',
    });

    expect(message).toContain('【AnimaLink 協同照顧邀請】');
    expect(message).toContain('Mega');
    expect(message).toContain('ow***@example.com');
    expect(message).toContain('https://app.test/invite/abc123');
    expect(message).toContain('步驟：① 確認邀請');
  });
});
