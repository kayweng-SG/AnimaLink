import { useState } from 'react';
import { PET_CLOSE_REASONS } from '@/data/petCloseReasons';
import type { PetCloseReason } from '@/lib/pets/petLifecycleTypes';
import type { PetRow } from '@/types/database';

type ClosePetModalProps = {
  pet: PetRow;
  open: boolean;
  busy?: boolean;
  onClose: () => void;
  onConfirm: (reason: PetCloseReason, note: string) => void;
};

export default function ClosePetModal({
  pet,
  open,
  busy = false,
  onClose,
  onConfirm,
}: ClosePetModalProps) {
  const [reason, setReason] = useState<PetCloseReason | null>(null);
  const [note, setNote] = useState('');

  if (!open) return null;

  const canSubmit = reason != null && !busy;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="close-pet-title"
    >
      <div className="w-full max-w-md rounded-3xl bg-white p-5 shadow-xl">
        <h2 id="close-pet-title" className="text-base font-black text-gray-900">
          關閉「{pet.name}」的檔案
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-gray-500">
          關閉後將不再出現在首頁與打卡流程，但歷史紀錄會保留，並可在「我的寵物」查看。
        </p>

        <div className="mt-4 space-y-2">
          <p className="text-[11px] font-bold text-gray-600">關閉原因</p>
          <div className="grid gap-2">
            {PET_CLOSE_REASONS.map((option) => {
              const selected = reason === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setReason(option.id)}
                  className={`rounded-2xl border px-3 py-3 text-left transition-all ${
                    selected
                      ? 'border-orange-300 bg-orange-50'
                      : 'border-gray-200 bg-white hover:border-orange-200'
                  }`}
                >
                  <p className="text-sm font-bold text-gray-900">
                    <span className="mr-1" aria-hidden>
                      {option.icon}
                    </span>
                    {option.label}
                  </p>
                  <p className="mt-0.5 text-[10px] text-gray-500">
                    {option.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4">
          <label
            htmlFor="close-pet-note"
            className="mb-1 block text-[11px] font-bold text-gray-600"
          >
            補充說明（選填）
          </label>
          <textarea
            id="close-pet-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={200}
            rows={2}
            placeholder="例如：2024 年離開我們"
            className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-400"
          />
        </div>

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="flex-1 rounded-xl border border-gray-200 py-2.5 text-sm font-bold text-gray-600"
          >
            取消
          </button>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => {
              if (!reason) return;
              onConfirm(reason, note);
            }}
            className="flex-1 rounded-xl bg-gray-900 py-2.5 text-sm font-bold text-white disabled:opacity-50"
          >
            {busy ? '處理中…' : '確認關閉'}
          </button>
        </div>
      </div>
    </div>
  );
}
