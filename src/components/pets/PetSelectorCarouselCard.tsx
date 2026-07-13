import { useEffect, useRef } from 'react';
import PetAvatar from '@/components/pets/PetAvatar';
import type { PetRow } from '@/types/database';
import { Link } from 'react-router-dom';

export type PetSelectorCarouselCardProps = {
  pets: PetRow[];
  activePet: PetRow;
  onSelect: (petId: string) => void;
  variant?: 'full' | 'switch-only' | 'profile';
  onEditProfile?: () => void;
  isEditingProfile?: boolean;
  onCancelEditProfile?: () => void;
};

function breedLabel(pet: PetRow): string {
  return pet.breed_name_zh?.trim() || '品種未設定';
}

function CarouselArrowButton({
  direction,
  onClick,
  disabled,
}: {
  direction: 'left' | 'right';
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={direction === 'left' ? '上一隻寵物' : '下一隻寵物'}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-orange-100 bg-white text-base font-bold text-orange-600 shadow-sm transition-all hover:border-orange-200 hover:bg-orange-50 active:scale-95 disabled:cursor-not-allowed disabled:opacity-30"
    >
      <span aria-hidden>{direction === 'left' ? '◀' : '▶'}</span>
    </button>
  );
}

function getAdjacentPetId(
  pets: PetRow[],
  currentPetId: string,
  direction: 'prev' | 'next',
): string | null {
  if (pets.length <= 1) return null;
  const index = pets.findIndex((pet) => pet.id === currentPetId);
  if (index === -1) return pets[0]?.id ?? null;
  const offset = direction === 'prev' ? -1 : 1;
  return pets[(index + offset + pets.length) % pets.length]?.id ?? null;
}

function ProfileEditAction({
  isEditingProfile,
  onEditProfile,
  onCancelEditProfile,
  className,
}: {
  isEditingProfile: boolean;
  onEditProfile?: () => void;
  onCancelEditProfile?: () => void;
  className?: string;
}) {
  const baseClass =
    className ?? 'text-xs font-bold text-orange-600 hover:text-orange-700';

  if (isEditingProfile) {
    return (
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onCancelEditProfile?.();
        }}
        className={className ?? 'text-xs font-bold text-gray-500 hover:text-gray-700'}
      >
        收起
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onEditProfile?.();
      }}
      className={baseClass}
    >
      編輯檔案
    </button>
  );
}

function ProfilePetCarousel({
  pets,
  activePet,
  onSelect,
  onEditProfile,
  isEditingProfile,
  onCancelEditProfile,
}: {
  pets: PetRow[];
  activePet: PetRow;
  onSelect: (petId: string) => void;
  onEditProfile?: () => void;
  isEditingProfile: boolean;
  onCancelEditProfile?: () => void;
}) {
  const cardRefs = useRef(new Map<string, HTMLButtonElement>());

  useEffect(() => {
    const selected = cardRefs.current.get(activePet.id);
    selected?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [activePet.id]);

  return (
    <div className="-mx-1 snap-x snap-mandatory overflow-x-auto px-1 scroll-px-1">
      <ul className="flex min-w-max gap-2.5 pb-0.5">
        {pets.map((pet) => {
          const selected = pet.id === activePet.id;
          return (
            <li key={pet.id} className="snap-center">
              <div
                className={`w-[9.5rem] rounded-2xl border transition-all ${
                  selected
                    ? 'border-orange-300 bg-gradient-to-br from-orange-50 to-amber-50/80 shadow-sm ring-1 ring-orange-200'
                    : 'border-gray-200 bg-white hover:border-orange-200'
                }`}
              >
                <div className="flex items-start gap-2 px-3 pb-3 pt-3">
                  <button
                    ref={(node) => {
                      if (node) cardRefs.current.set(pet.id, node);
                      else cardRefs.current.delete(pet.id);
                    }}
                    type="button"
                    onClick={() => onSelect(pet.id)}
                    aria-pressed={selected}
                    aria-label={`切換至 ${pet.name}`}
                    className="min-w-0 flex-1 text-left active:scale-[0.99]"
                  >
                    <PetAvatar
                      name={pet.name}
                      avatarUrl={pet.avatarUrl}
                      size="xs"
                      className="mb-2"
                    />
                    <p
                      className={`mt-2 truncate text-sm font-bold ${
                        selected ? 'text-orange-800' : 'text-gray-800'
                      }`}
                    >
                      {pet.name}
                    </p>
                    <p className="mt-0.5 truncate text-[10px] text-gray-500">
                      {breedLabel(pet)}
                    </p>
                    {!selected && (
                      <p className="mt-2 text-[10px] font-bold text-gray-400">
                        點擊切換
                      </p>
                    )}
                  </button>

                  {selected && (
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="rounded-full bg-green-50 px-2 py-0.5 text-[9px] font-bold text-green-600">
                        已就緒
                      </span>
                      <ProfileEditAction
                        isEditingProfile={isEditingProfile}
                        onEditProfile={onEditProfile}
                        onCancelEditProfile={onCancelEditProfile}
                        className="text-[10px] font-bold text-orange-600 hover:text-orange-700"
                      />
                    </div>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ProfilePetManager({
  pets,
  activePet,
  onSelect,
  onEditProfile,
  isEditingProfile,
  onCancelEditProfile,
}: {
  pets: PetRow[];
  activePet: PetRow;
  onSelect: (petId: string) => void;
  onEditProfile?: () => void;
  isEditingProfile: boolean;
  onCancelEditProfile?: () => void;
}) {
  const hasMultiple = pets.length > 1;

  if (!hasMultiple) {
    return (
      <div className="w-full rounded-2xl border border-orange-100/90 bg-white/90 shadow-sm backdrop-blur-sm">
        <div className="flex items-center gap-3 p-4">
          <PetAvatar name={activePet.name} avatarUrl={activePet.avatarUrl} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-bold text-gray-900">
              {activePet.name}
            </p>
            <p className="truncate text-xs text-gray-500">
              {breedLabel(activePet)}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <span className="rounded-full bg-green-50 px-2.5 py-1 text-[10px] font-bold text-green-600">
              已就緒
            </span>
            <ProfileEditAction
              isEditingProfile={isEditingProfile}
              onEditProfile={onEditProfile}
              onCancelEditProfile={onCancelEditProfile}
              className="text-[10px] font-bold text-orange-600 hover:text-orange-700"
            />
          </div>
        </div>
        <div className="border-t border-orange-50 px-4 py-2.5">
          <Link
            to="/pets"
            className="block text-center text-[11px] font-bold text-orange-600 hover:text-orange-700"
          >
            管理寵物 →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full rounded-2xl border border-orange-100/90 bg-white/90 shadow-sm backdrop-blur-sm">
      <p className="px-4 pt-4 pb-3 text-xs text-gray-500">
        左右滑動或點箭頭切換寵物 共{pets.length}隻
      </p>

      <div className="flex items-center gap-1 px-2 pb-3">
        <CarouselArrowButton
          direction="left"
          disabled={pets.length <= 1}
          onClick={() => {
            const prevId = getAdjacentPetId(pets, activePet.id, 'prev');
            if (prevId) onSelect(prevId);
          }}
        />
        <div className="min-w-0 flex-1">
          <ProfilePetCarousel
            pets={pets}
            activePet={activePet}
            onSelect={onSelect}
            onEditProfile={onEditProfile}
            isEditingProfile={isEditingProfile}
            onCancelEditProfile={onCancelEditProfile}
          />
        </div>
        <CarouselArrowButton
          direction="right"
          disabled={pets.length <= 1}
          onClick={() => {
            const nextId = getAdjacentPetId(pets, activePet.id, 'next');
            if (nextId) onSelect(nextId);
          }}
        />
      </div>

      <div className="border-t border-orange-50 px-4 py-2.5">
        <Link
          to="/pets"
          className="block text-center text-[11px] font-bold text-orange-600 hover:text-orange-700"
        >
          管理全部寵物 →
        </Link>
      </div>
    </div>
  );
}

export default function PetSelectorCarouselCard({
  pets,
  activePet,
  onSelect,
  variant = 'full',
  onEditProfile,
  isEditingProfile = false,
  onCancelEditProfile,
}: PetSelectorCarouselCardProps) {
  const hasMultiple = pets.length > 1;
  const switchOnly = variant === 'switch-only';
  const isProfile = variant === 'profile';

  if (isProfile) {
    return (
      <ProfilePetManager
        pets={pets}
        activePet={activePet}
        onSelect={onSelect}
        onEditProfile={onEditProfile}
        isEditingProfile={isEditingProfile}
        onCancelEditProfile={onCancelEditProfile}
      />
    );
  }

  return (
    <div className={`w-full ${switchOnly ? '' : 'mx-auto mt-8 max-w-xs'}`}>
      {!switchOnly && (
        <div className="rounded-2xl border border-orange-100/90 bg-white/80 p-4 text-left shadow-sm backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <PetAvatar name={activePet.name} avatarUrl={activePet.avatarUrl} size="md" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-gray-400">目前測驗對象</p>
              <p className="truncate text-base font-bold text-gray-900">
                {activePet.name}
              </p>
              <p className="truncate text-xs text-gray-500">
                {breedLabel(activePet)}
              </p>
            </div>
            <span className="ml-auto shrink-0 rounded-full bg-green-50 px-2.5 py-1 text-[10px] font-bold text-green-600">
              已就緒
            </span>
          </div>
        </div>
      )}

      {hasMultiple && (
        <div className={switchOnly ? '' : 'mt-3'}>
          <p className="mb-2 text-center text-[11px] font-medium text-gray-400">
            切換寵物（此帳號已綁定 {pets.length} 隻）
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {pets.map((pet) => {
              const selected = pet.id === activePet.id;
              return (
                <button
                  key={pet.id}
                  type="button"
                  onClick={() => onSelect(pet.id)}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold transition-all active:scale-[0.98] ${
                    selected
                      ? 'bg-orange-500 text-white shadow-md shadow-orange-200/60'
                      : 'border border-orange-100 bg-white text-gray-600 hover:border-orange-200 hover:text-orange-700'
                  }`}
                >
                  {pet.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <Link
        to="/pets"
        className="mt-3 block text-center text-[11px] font-bold text-orange-600 hover:text-orange-700"
      >
        管理全部寵物 →
      </Link>
    </div>
  );
}
