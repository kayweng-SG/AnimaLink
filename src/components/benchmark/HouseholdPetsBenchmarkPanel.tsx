import PetAvatar from '@/components/pets/PetAvatar';
import type { HouseholdPetBenchmark } from '@/lib/benchmark/fetchHouseholdPetsBenchmark';
import type { PetRow } from '@/types/database';

type HouseholdPetsBenchmarkPanelProps = {
  rows: HouseholdPetBenchmark[];
  pets: PetRow[];
};

export default function HouseholdPetsBenchmarkPanel({
  rows,
  pets,
}: HouseholdPetsBenchmarkPanelProps) {
  const petMap = new Map(pets.map((pet) => [pet.id, pet]));

  return (
    <section className="rounded-2xl border border-sky-100 bg-white p-4 shadow-sm">
      <h2 className="text-sm font-bold text-gray-900">家中多寵對比</h2>
      <p className="mt-0.5 text-[10px] text-gray-500">
        比較各寵物個人基準與各自常模的偏離程度
      </p>

      <ul className="mt-4 space-y-3">
        {rows.map((row) => {
          const pet = petMap.get(row.petId);

          return (
            <li
              key={row.petId}
              className="flex gap-3 rounded-xl border border-sky-50 bg-sky-50/50 px-3 py-2.5"
            >
              <PetAvatar
                name={row.petName}
                avatarUrl={pet?.avatarUrl}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-gray-800">{row.petName}</p>
                <div className="mt-1 grid grid-cols-2 gap-2 text-[10px]">
                  <div>
                    <p className="text-gray-500">活動量</p>
                    <p className="font-bold text-sky-700">
                      {row.activityValue != null
                        ? row.activityValue.toFixed(1)
                        : '—'}
                    </p>
                    <p className="text-gray-400">{row.activityStatus}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">情緒</p>
                    <p className="font-bold text-sky-700">
                      {row.emotionValue != null
                        ? row.emotionValue.toFixed(1)
                        : '—'}
                    </p>
                    <p className="text-gray-400">{row.emotionStatus}</p>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
