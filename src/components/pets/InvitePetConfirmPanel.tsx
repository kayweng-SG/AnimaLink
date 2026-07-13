import type { User } from '@supabase/supabase-js';
import type { CaregiverInvitePreview } from '@/lib/pets/caregiverInviteTypes';
import { maskInviterEmail } from '@/lib/pets/maskInviterEmail';

type InvitePetConfirmPanelProps = {
  preview: CaregiverInvitePreview;
  user: User;
  busy: boolean;
  error: string | null;
  onConfirm: () => void;
  onSwitchAccount: () => void;
};

export default function InvitePetConfirmPanel({
  preview,
  user,
  busy,
  error,
  onConfirm,
  onSwitchAccount,
}: InvitePetConfirmPanelProps) {
  return (
    <div className="w-full rounded-2xl border border-orange-100 bg-white p-5 shadow-sm">
      <p className="text-center text-xs font-bold text-orange-600">步驟 4：確認加入寵物</p>
      <p className="mt-2 text-center text-[11px] text-gray-500">
        登入帳號：<span className="font-bold text-gray-800">{user.email}</span>
      </p>

      <div className="mt-4 rounded-xl border-2 border-orange-200 bg-orange-50/60 p-4 text-center">
        <p className="text-3xl" aria-hidden>
          🐾
        </p>
        <p className="mt-2 text-lg font-black text-gray-900">{preview.petName}</p>
        <p className="mt-1 text-[10px] text-gray-500">
          由 {maskInviterEmail(preview.inviterEmail)} 邀請加入
        </p>
      </div>

      <p className="mt-3 text-center text-[10px] leading-relaxed text-gray-500">
        確認後將此寵物加入你的照顧列表，並設為目前使用中寵物
      </p>

      {error && (
        <p role="alert" className="mt-4 text-center text-xs text-red-600">
          {error}
        </p>
      )}

      <button
        type="button"
        disabled={busy}
        onClick={onConfirm}
        className="mt-4 w-full rounded-xl bg-orange-500 py-3 text-sm font-bold text-white shadow-md transition-all hover:bg-orange-600 disabled:opacity-50"
      >
        {busy ? '加入中…' : `確認加入 ${preview.petName}`}
      </button>

      <button
        type="button"
        disabled={busy}
        onClick={onSwitchAccount}
        className="mt-3 w-full text-center text-xs font-bold text-gray-500 underline disabled:opacity-50"
      >
        不是這個帳號？切換登入
      </button>
    </div>
  );
}
