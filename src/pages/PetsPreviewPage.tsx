import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import AddPetForm, { type AddPetFormValues } from '@/components/pets/AddPetForm';
import NoPetOnboarding from '@/components/pets/NoPetOnboarding';
import PetListCard from '@/components/pets/PetListCard';
import PetSelectorCard from '@/components/pets/PetSelectorCarouselCard';
import type { PetRow } from '@/types/database';

const DEMO_PETS: PetRow[] = [
  { id: 'pet-1', name: 'Mega', breed_name_zh: '柴犬', bindingRole: 'PRIMARY' },
  { id: 'pet-2', name: 'Milo', breed_name_zh: '柯基', bindingRole: 'MEMBER' },
  { id: 'pet-3', name: 'Nana', breed_name_zh: '拉布拉多', bindingRole: 'PRIMARY' },
];

function buildPetFromDraft(draft: AddPetFormValues, index: number): PetRow {
  return {
    id: `pet-demo-${Date.now()}-${index}`,
    name: draft.name.trim(),
    breed_name_zh: draft.breedLabel.trim() || '未設定',
    bindingRole: 'PRIMARY',
    caregiverTitle: draft.caregiverTitle.trim() || null,
  };
}

export default function PetsPreviewPage() {
  const [showEmpty, setShowEmpty] = useState(false);
  const [pets, setPets] = useState<PetRow[]>(DEMO_PETS);
  const [activePetId, setActivePetId] = useState<string>(DEMO_PETS[0].id);
  const [showAddForm, setShowAddForm] = useState(false);

  const activePet = useMemo(
    () => pets.find((pet) => pet.id === activePetId) ?? pets[0] ?? null,
    [pets, activePetId],
  );

  if (showEmpty) {
    return (
      <NoPetOnboarding
        onCreatePet={async () => {
          setShowEmpty(false);
        }}
        title="寵物管理預覽（空狀態）"
        description="這是未建立寵物時的引導畫面。按下建立按鈕後會回到一般預覽。"
      />
    );
  }

  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-gradient-to-br from-orange-50 via-amber-50/80 to-white px-6 pb-8 pt-10">
      <header className="mb-6">
        <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2">
          <p className="text-xs font-bold text-amber-800">
            預覽模式：這個頁面只用於看版型，不會寫入資料庫。
          </p>
        </div>
        <h1 className="text-xl font-black text-gray-900">寵物管理預覽頁</h1>
        <p className="mt-1 text-sm text-gray-500">
          使用 mock 資料快速檢視 UI，不需登入或連線資料庫。
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowEmpty(true)}
            className="rounded-xl border border-orange-200 bg-white px-3 py-2 text-xs font-bold text-orange-700"
          >
            切換到空狀態預覽
          </button>
          <Link
            to="/pets"
            className="rounded-xl bg-gray-900 px-3 py-2 text-xs font-bold text-white"
          >
            前往真實寵物管理 /pets
          </Link>
        </div>
      </header>

      {activePet && (
        <div className="mb-4">
          <PetSelectorCard pets={pets} activePet={activePet} onSelect={setActivePetId} />
        </div>
      )}

      <section className="space-y-3">
        {pets.map((pet) => (
          <PetListCard
            key={pet.id}
            pet={pet}
            isActive={pet.id === activePetId}
            onSelect={() => setActivePetId(pet.id)}
            onLeave={() => {
              setPets((prev) => prev.filter((item) => item.id !== pet.id));
              if (pet.id === activePetId) {
                const next = pets.find((item) => item.id !== pet.id);
                if (next) setActivePetId(next.id);
              }
            }}
            onClosePet={() => {
              setPets((prev) => prev.filter((item) => item.id !== pet.id));
              if (pet.id === activePetId) {
                const next = pets.find((item) => item.id !== pet.id);
                if (next) setActivePetId(next.id);
              }
            }}
          />
        ))}
      </section>

      <div className="mt-6">
        {showAddForm ? (
          <div className="space-y-3">
            <AddPetForm
              compact
              submitLabel="新增到預覽列表"
              onSubmit={async (input) => {
                const nextDraft: AddPetFormValues = {
                  name: input.name,
                  breedId: input.breedId,
                  breedLabel: input.breedLabel,
                  birthDate: input.birthDate,
                  currentWeight: String(input.currentWeight),
                  gender: input.gender,
                  isNeutered: input.isNeutered,
                  caregiverTitle: input.caregiverTitle ?? '',
                };

                // 用「目前 pets 數量」當作 demo 索引，避免依賴 React state 更新順序。
                setPets((prev) => {
                  const newPet = buildPetFromDraft(nextDraft, prev.length);
                  setActivePetId(newPet.id);
                  return [...prev, newPet];
                });

                setShowAddForm(false);
              }}
            />
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="w-full rounded-xl border border-gray-200 bg-white py-2.5 text-sm font-bold text-gray-600"
            >
              取消
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowAddForm(true)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-orange-200 bg-white/60 py-4 text-sm font-bold text-orange-700 transition-all hover:border-orange-300 hover:bg-white"
          >
            <span className="text-lg">＋</span>
            新增另一隻寵物（預覽）
          </button>
        )}
      </div>
    </div>
  );
}
