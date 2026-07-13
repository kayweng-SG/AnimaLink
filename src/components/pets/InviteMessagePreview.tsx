import { composeCaregiverInviteMessage } from '@/lib/pets/composeCaregiverInviteMessage';
import { maskInviterEmail } from '@/lib/pets/maskInviterEmail';
import { copyTextToClipboard } from '@/lib/utils/copyTextToClipboard';

type InviteMessagePreviewProps = {
  petName: string;
  inviterEmail: string;
  inviteUrl: string;
  expiresAt: string;
  fullMessage: string;
  onCopyLink: () => void;
  onCopyMessage: () => void;
};

export default function InviteMessagePreview({
  petName,
  inviterEmail,
  inviteUrl,
  expiresAt,
  fullMessage,
  onCopyLink,
  onCopyMessage,
}: InviteMessagePreviewProps) {
  const expiryLabel = new Date(expiresAt).toLocaleString('zh-TW', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  return (
    <div className="rounded-xl border border-orange-100 bg-orange-50/50 p-3">
      <p className="text-[10px] font-bold text-orange-800">邀請文案預覽</p>

      <div className="mt-2 space-y-2 text-[10px] leading-relaxed text-gray-700">
        <p className="font-bold text-gray-800">【AnimaLink 協同照顧邀請】</p>
        <p>
          {maskInviterEmail(inviterEmail)} 邀請你一起照顧 {petName} 🐾
        </p>
        <p>點擊連結加入（註冊並驗證信箱後即可共同打卡）：</p>
        <a
          href={inviteUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="block break-all font-bold text-orange-700 underline"
        >
          {inviteUrl}
        </a>
        <p className="text-gray-500">連結有效至 {expiryLabel}</p>
        <p className="text-gray-500">
          步驟：① 確認邀請 → ② 登入／註冊 → ③ 驗證信箱 → ④ 確認加入寵物
        </p>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <a
          href={inviteUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg border border-orange-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-orange-700"
        >
          開啟連結
        </a>
        <button
          type="button"
          onClick={() => void copyTextToClipboard(inviteUrl).then(onCopyLink)}
          className="rounded-lg border border-orange-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-orange-700"
        >
          複製連結
        </button>
        <button
          type="button"
          onClick={() => void copyTextToClipboard(fullMessage).then(onCopyMessage)}
          className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-gray-700"
        >
          複製全文
        </button>
      </div>
    </div>
  );
}

export function buildInviteFullMessage(params: {
  petName: string;
  inviterEmail: string;
  inviteUrl: string;
  expiresAt: string;
}): string {
  return composeCaregiverInviteMessage(params);
}
