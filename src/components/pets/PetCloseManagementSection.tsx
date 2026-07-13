import type { PetRow } from '@/types/database';

type PetCloseManagementSectionProps = {
  pet: PetRow;
  busy?: boolean;
  onOpenClose: () => void;
};

export default function PetCloseManagementSection({
  pet,
  busy = false,
  onOpenClose,
}: PetCloseManagementSectionProps) {
  if (pet.bindingRole !== 'PRIMARY') return null;

  return (
    <section className="rounded-2xl border border-gray-200 bg-gray-50/80 p-4">
      <p className="text-xs font-bold text-gray-700">關閉管理</p>
      <p className="mt-1 text-[10px] leading-relaxed text-gray-500">
        若寵物過世、走失、送養或送回老家，可關閉檔案。關閉後不再出現在首頁，歷史紀錄仍可在「我的寵物」查看。
      </p>
      <button
        type="button"
        onClick={onOpenClose}
        disabled={busy}
        className="mt-3 w-full rounded-xl border border-gray-300 bg-white py-2.5 text-sm font-bold text-gray-700 transition-all hover:border-gray-400 hover:bg-gray-50 disabled:opacity-50"
      >
        關閉此寵物檔案
      </button>
    </section>
  );
}
