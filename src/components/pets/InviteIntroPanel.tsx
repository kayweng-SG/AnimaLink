import type { CaregiverInvitePreview } from '@/lib/pets/caregiverInviteTypes';
import { maskInviterEmail } from '@/lib/pets/maskInviterEmail';

type InviteIntroPanelProps = {
  preview: CaregiverInvitePreview;
  onContinue: () => void;
};

export default function InviteIntroPanel({ preview, onContinue }: InviteIntroPanelProps) {
  const expiryLabel = new Date(preview.expiresAt).toLocaleString('zh-TW', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  return (
    <div className="w-full rounded-2xl border border-orange-100 bg-white p-5 shadow-sm">
      <p className="text-center text-xs font-bold text-orange-600">步驟 1：確認邀請</p>
      <p className="mt-3 text-center text-sm leading-relaxed text-gray-700">
        <span className="font-bold text-gray-900">
          {maskInviterEmail(preview.inviterEmail)}
        </span>
        {' '}邀請你成為{' '}
        <span className="font-bold text-orange-700">{preview.petName}</span>
        {' '}的協同照顧者
      </p>
      <ul className="mt-4 space-y-2 text-[11px] text-gray-600">
        <li className="flex gap-2">
          <span aria-hidden>✓</span>
          <span>共同打卡與查看行為紀錄</span>
        </li>
        <li className="flex gap-2">
          <span aria-hidden>✓</span>
          <span>可人工確認 Data Override</span>
        </li>
        <li className="flex gap-2">
          <span aria-hidden>✓</span>
          <span>邀請有效至 {expiryLabel}</span>
        </li>
      </ul>
      <button
        type="button"
        onClick={onContinue}
        className="mt-5 w-full rounded-xl bg-orange-500 py-3 text-sm font-bold text-white shadow-md transition-all hover:bg-orange-600"
      >
        我願意加入，繼續
      </button>
    </div>
  );
}
