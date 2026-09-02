import { Link } from 'react-router-dom';
import PetAvatar from '@/components/pets/PetAvatar';
import { getPetCloseReasonLabel } from '@/data/petCloseReasons';
import { describePetClosure, formatPetClosedAt } from '@/lib/pets/describePetClosure';
import { formatCaregiverTitleLabel } from '@/lib/pets/formatCaregiverTitle';
import { isPetClosed } from '@/lib/pets/petLifecycleTypes';
import type { PetRow } from '@/types/database';

type PetListCardProps = {
  pet: PetRow;
  isActive: boolean;
  onSelect: () => void;
  onLeave?: () => void;
  onClosePet?: () => void;
  onReopenPet?: () => void;
  onViewRecords?: () => void;
  actionBusy?: boolean;
};

function breedLabel(pet: PetRow): string {
  return pet.breedNameZh?.trim() || '品種未設定';
}

function roleLabel(role?: string): string {
  if (role === 'PRIMARY') return '主要飼主';
  if (role === 'MEMBER') return '協同照顧';
  return '已綁定';
}

export default function PetListCard({
  pet,
  isActive,
  onSelect,
  onLeave,
  onClosePet,
  onReopenPet,
  onViewRecords,
  actionBusy,
}: PetListCardProps) {
  const isPrimary = pet.bindingRole === 'PRIMARY';
  const isMember = pet.bindingRole === 'MEMBER';
  const closed = isPetClosed(pet);
  const closureLabel = describePetClosure(pet);
  const caregiverLabel = formatCaregiverTitleLabel(pet.name, pet.caregiverTitle);

  return (
    <article
      className={`rounded-2xl border p-4 transition-all ${
        closed
          ? 'border-gray-200 bg-gray-50/90 opacity-95'
          : isActive
            ? 'border-orange-300 bg-orange-50/80 shadow-sm shadow-orange-100'
            : 'border-orange-100 bg-white/90'
      }`}
    >
      <div className="flex items-start gap-3">
        <PetAvatar
          name={pet.name}
          avatarUrl={pet.avatarUrl}
          size="md"
          grayscale={closed}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3
              className={`truncate text-base font-bold ${
                closed ? 'text-gray-600' : 'text-gray-900'
              }`}
            >
              {pet.name}
            </h3>
            {closed ? (
              <span className="rounded-full bg-gray-200 px-2 py-0.5 text-[10px] font-bold text-gray-600">
                已關閉
              </span>
            ) : (
              isActive && (
                <span className="rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-bold text-white">
                  使用中
                </span>
              )
            )}
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-600">
              {roleLabel(pet.bindingRole)}
            </span>
          </div>
          <p className="mt-0.5 truncate text-xs text-gray-500">{breedLabel(pet)}</p>
          {caregiverLabel && (
            <p className="mt-0.5 truncate text-[11px] font-medium text-orange-600">
              {caregiverLabel}
            </p>
          )}
          {closed && closureLabel && (
            <p className="mt-1 text-[10px] leading-relaxed text-gray-500">
              {getPetCloseReasonLabel(pet.closedReason ?? '')}
              {pet.closedAt ? ` · ${formatPetClosedAt(pet.closedAt)}` : ''}
              {pet.closedReasonNote ? ` · ${pet.closedReasonNote}` : ''}
            </p>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {closed ? (
          <>
            <button
              type="button"
              onClick={onViewRecords}
              className="rounded-xl bg-gray-700 px-3 py-2 text-xs font-bold text-white transition-all active:scale-[0.98]"
            >
              查看歷史紀錄
            </button>
            {isPrimary && onReopenPet && (
              <button
                type="button"
                onClick={onReopenPet}
                disabled={actionBusy}
                className="rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-bold text-orange-700 transition-all hover:border-orange-300 hover:bg-orange-100 disabled:opacity-50"
              >
                {actionBusy ? '處理中…' : '重新開啟'}
              </button>
            )}
          </>
        ) : (
          <>
            {!isActive && (
              <button
                type="button"
                onClick={onSelect}
                className="rounded-xl bg-orange-500 px-3 py-2 text-xs font-bold text-white shadow-sm transition-all active:scale-[0.98]"
              >
                切換到此寵物
              </button>
            )}
            <Link
              to="/profile"
              state={{ openProfileEdit: true }}
              onClick={onSelect}
              className="rounded-xl border border-orange-100 bg-white px-3 py-2 text-xs font-bold text-orange-700 transition-all hover:border-orange-200"
            >
              編輯檔案
            </Link>
            {isMember && onLeave && (
              <button
                type="button"
                onClick={onLeave}
                disabled={actionBusy}
                className="rounded-xl border border-gray-200 px-3 py-2 text-xs font-bold text-gray-500 transition-all hover:border-red-200 hover:text-red-600 disabled:opacity-50"
              >
                {actionBusy ? '處理中…' : '離開協同照顧'}
              </button>
            )}
            {isPrimary && onClosePet && (
              <button
                type="button"
                onClick={onClosePet}
                disabled={actionBusy}
                className="rounded-xl border border-gray-200 px-3 py-2 text-xs font-bold text-gray-500 transition-all hover:border-gray-400 hover:text-gray-700 disabled:opacity-50"
              >
                {actionBusy ? '處理中…' : '關閉寵物'}
              </button>
            )}
          </>
        )}
      </div>
    </article>
  );
}
