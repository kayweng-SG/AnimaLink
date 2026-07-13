import PetAvatar from '@/components/pets/PetAvatar';
import type { PetRow } from '@/types/database';

type TrackPetSwitcherProps = {
  pets: PetRow[];
  activePet: PetRow;
  onSelect: (petId: string) => void;
};

export default function TrackPetSwitcher({
  pets,
  activePet,
  onSelect,
}: TrackPetSwitcherProps) {
  if (pets.length <= 1) return null;

  return (
    <section
      className="border-b border-orange-100/80 bg-gradient-to-b from-orange-50/60 to-white px-4 py-3"
      aria-label="打卡寵物切換"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-bold text-orange-600">
          切換寵物 · 依序打卡
        </p>
        <p className="text-[10px] text-gray-400">共 {pets.length} 隻</p>
      </div>
      <div
        className="mt-2 flex gap-2 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        role="tablist"
        aria-label="寵物列表"
      >
        {pets.map((pet) => {
          const selected = pet.id === activePet.id;
          return (
            <button
              key={pet.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => onSelect(pet.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full py-2 pl-2 pr-3.5 text-xs font-bold transition-all active:scale-[0.97] ${
                selected
                  ? 'bg-orange-500 text-white shadow-md shadow-orange-200/60'
                  : 'border border-orange-100 bg-white text-gray-600 hover:border-orange-200 hover:text-orange-700'
              }`}
            >
              <PetAvatar
                name={pet.name}
                avatarUrl={pet.avatarUrl}
                size="xs"
                className={selected ? 'ring-2 ring-white/80' : ''}
              />
              {pet.name}
            </button>
          );
        })}
      </div>
    </section>
  );
}
