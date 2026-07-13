import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PetAvatar from '@/components/pets/PetAvatar';
import BreedTraitsModal from '@/components/pets/BreedTraitsModal';
import { getBreedTraitsProfile } from '@/data/breedTraits';
import { getBreedIdByLabel } from '@/data/breedOptions';
import { formatPetAgeLabel } from '@/lib/pets/formatPetAgeLabel';
import type { PetRow } from '@/types/database';

type DashboardPetSwitcherProps = {
  pets: PetRow[];
  activePet: PetRow;
  onSelect: (petId: string) => void;
  switching?: boolean;
};

function breedLabel(pet: PetRow): string {
  return pet.breed_name_zh?.trim() || '品種未設定';
}

export default function DashboardPetSwitcher({
  pets,
  activePet,
  onSelect,
  switching = false,
}: DashboardPetSwitcherProps) {
  const [traitsOpen, setTraitsOpen] = useState(false);
  const hasMultiple = pets.length > 1;

  const ageLabel = formatPetAgeLabel(activePet.birth_date);
  const breedTraitsProfile = useMemo(
    () =>
      getBreedTraitsProfile(
        getBreedIdByLabel(activePet.breed_name_zh),
        activePet.breed_name_zh,
      ),
    [activePet.breed_name_zh],
  );

  return (
    <>
      <section
        className="rounded-2xl border border-orange-100/90 bg-white/90 p-3 shadow-sm backdrop-blur-sm"
        aria-label="切換目前寵物"
      >
        <div className="flex items-center gap-3">
          <PetAvatar
            name={activePet.name}
            avatarUrl={activePet.avatarUrl}
            size="sm"
            className={switching ? 'opacity-60' : ''}
          />
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-wide text-orange-500">
              目前查看
            </p>
            <p className="truncate text-sm font-black text-gray-900">
              {activePet.name}
              {ageLabel ? (
                <span className="font-bold text-gray-500">{ageLabel}</span>
              ) : null}
            </p>
            <p className="truncate text-[11px] text-gray-500">
              <span>{breedLabel(activePet)}</span>
              <button
                type="button"
                onClick={() => setTraitsOpen(true)}
                className="ml-1.5 font-bold text-orange-600 underline decoration-orange-300 underline-offset-2 hover:text-orange-700"
              >
                犬種特徵
              </button>
              {switching ? ' · 切換中…' : ''}
            </p>
          </div>
          <Link
            to="/pets"
            className="shrink-0 rounded-full bg-gray-900 px-2.5 py-1 text-[10px] font-bold text-white"
          >
            管理
          </Link>
        </div>

        {hasMultiple && (
          <div className="mt-3">
            <p className="mb-2 text-[10px] font-medium text-gray-400">
              快捷切換（{pets.length} 隻）
            </p>
            <div
              className="flex gap-2 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              role="tablist"
              aria-label="寵物快捷切換"
            >
              {pets.map((pet) => {
                const selected = pet.id === activePet.id;
                return (
                  <button
                    key={pet.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    disabled={switching && selected}
                    onClick={() => onSelect(pet.id)}
                    className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-bold transition-all active:scale-[0.97] disabled:cursor-wait ${
                      selected
                        ? 'bg-orange-500 text-white shadow-md shadow-orange-200/60'
                        : 'border border-orange-100 bg-orange-50/50 text-gray-600 hover:border-orange-200 hover:bg-white hover:text-orange-700'
                    }`}
                  >
                    {pet.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      <BreedTraitsModal
        profile={breedTraitsProfile}
        open={traitsOpen}
        onClose={() => setTraitsOpen(false)}
      />
    </>
  );
}
