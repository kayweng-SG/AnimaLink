import { maskInviterEmail } from '@/lib/pets/maskInviterEmail';

export function composeCaregiverInviteMessage(params: {
  petName: string;
  inviterEmail: string;
  inviteUrl: string;
  expiresAt: string;
}): string {
  const { petName, inviterEmail, inviteUrl, expiresAt } = params;
  const inviterLabel = maskInviterEmail(inviterEmail);
  const expiryLabel = new Date(expiresAt).toLocaleString('zh-TW', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  return [
    '【AnimaLink 協同照顧邀請】',
    `${inviterLabel} 邀請你一起照顧 ${petName} 🐾`,
    '',
    '點擊連結加入（註冊並驗證信箱後即可共同打卡）：',
    inviteUrl,
    '',
    `連結有效至 ${expiryLabel}`,
    '',
    '步驟：① 確認邀請 → ② 登入／註冊 → ③ 驗證信箱 → ④ 確認加入寵物',
  ].join('\n');
}
