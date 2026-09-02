import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AddPetForm from '@/components/pets/AddPetForm';
import ClosePetModal from '@/components/pets/ClosePetModal';
import PetListCard from '@/components/pets/PetListCard';
import NoPetOnboarding from '@/components/pets/NoPetOnboarding';
import LoadingScreen from '@/components/ui/LoadingScreen';
import { useActivePet } from '@/context/ActivePetContext';
import { useAuth } from '@/hooks/useAuth';
import { AnalyticsEvents } from '@/lib/analyticsEvents';
import { trackEvent } from '@/lib/analytics';
import { setStoredActivePetId } from '@/lib/pets/activePetStorage';
import { closePetProfile } from '@/lib/pets/closePetProfile';
import { createPetProfile } from '@/lib/pets/createPetProfile';
import { reopenPetProfile } from '@/lib/pets/reopenPetProfile';
import type { PetCloseReason } from '@/lib/pets/petLifecycleTypes';
import { unbindPetFromUser } from '@/lib/pets/unbindPetFromUser';
import type { PetProfileUpdateInput } from '@/lib/petProfile/petProfileService';
import type { PetRow } from '@/types/database';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';

export default function PetsPage() {
  const { user, supabase } = useAuth();
  const navigate = useNavigate();
  const {
    pets,
    activePets,
    closedPets,
    activePet,
    setActivePetId,
    isLoading,
    error,
    reload,
  } = useActivePet();
  const [busyPetId, setBusyPetId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [closeTarget, setCloseTarget] = useState<PetRow | null>(null);

  const handleCreatePet = useCallback(
    async (input: PetProfileUpdateInput) => {
      if (!supabase || !user) throw new Error('請先登入');

      const created = await createPetProfile(supabase, user.id, input);
      await reload();
      setActivePetId(created.id);
      setShowAddForm(false);
      setActionSuccess(`已新增「${created.name}」，您是主要飼主`);

      trackEvent(AnalyticsEvents.PET_CREATED, {
        pet_id: created.id,
        pet_count: pets.length + 1,
      });
    },
    [supabase, user, reload, setActivePetId, pets.length],
  );

  const handleSelectPet = useCallback(
    (petId: string) => {
      if (petId === activePet?.id) return;
      setActivePetId(petId);
      trackEvent(AnalyticsEvents.PET_SWITCHED, {
        pet_id: petId,
        source: 'pets_page',
      });
    },
    [activePet?.id, setActivePetId],
  );

  const handleLeave = useCallback(
    async (petId: string, petName: string) => {
      if (!supabase || !user) return;
      const confirmed = window.confirm(
        `確定要離開「${petName}」的協同照顧嗎？\n\n之後將無法查看此寵物的打卡與測驗紀錄。`,
      );
      if (!confirmed) return;

      setBusyPetId(petId);
      setActionError(null);
      setActionSuccess(null);

      try {
        await unbindPetFromUser(supabase, petId, user.id);
        await reload();
        setActionSuccess(`已離開「${petName}」的協同照顧`);
        trackEvent(AnalyticsEvents.PET_UNBOUND, { pet_id: petId });
      } catch (err) {
        setActionError(getErrorMessage(err));
      } finally {
        setBusyPetId(null);
      }
    },
    [supabase, user, reload],
  );

  const handleReopen = useCallback(
    async (pet: PetRow) => {
      if (!supabase) return;
      const confirmed = window.confirm(
        `確定要重新開啟「${pet.name}」的檔案嗎？\n\n重新開啟後將再次出現在首頁，可繼續打卡與測驗。`,
      );
      if (!confirmed) return;

      setBusyPetId(pet.id);
      setActionError(null);
      setActionSuccess(null);

      try {
        const result = await reopenPetProfile(supabase, pet.id);
        setStoredActivePetId(pet.id);
        await reload();
        setActionSuccess(result.message);
        trackEvent(AnalyticsEvents.PET_REOPENED, { pet_id: pet.id });
      } catch (err) {
        setActionError(getErrorMessage(err));
      } finally {
        setBusyPetId(null);
      }
    },
    [supabase, reload],
  );

  const handleConfirmClose = useCallback(
    async (reason: PetCloseReason, note: string) => {
      if (!supabase || !closeTarget) return;

      setBusyPetId(closeTarget.id);
      setActionError(null);
      setActionSuccess(null);

      try {
        const result = await closePetProfile(
          supabase,
          closeTarget.id,
          reason,
          note,
        );
        await reload();
        setActionSuccess(result.message);
        setCloseTarget(null);
        trackEvent(AnalyticsEvents.PET_CLOSED, {
          pet_id: closeTarget.id,
          reason,
        });
      } catch (err) {
        setActionError(getErrorMessage(err));
      } finally {
        setBusyPetId(null);
      }
    },
    [supabase, closeTarget, reload],
  );

  if (isLoading) return <LoadingScreen />;

  if (error && pets.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-8">
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
        <button
          type="button"
          onClick={() => void reload()}
          className="mt-4 rounded-xl border border-orange-200 bg-orange-50 px-4 py-2 text-sm font-bold text-orange-700"
        >
          重新載入
        </button>
      </div>
    );
  }

  if (pets.length === 0) {
    return <NoPetOnboarding onCreatePet={handleCreatePet} />;
  }

  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-gradient-to-br from-orange-50 via-amber-50/80 to-white px-6 pb-8 pt-10">
      <header className="mb-6">
        <h1 className="text-xl font-black text-gray-900">我的寵物</h1>
        <p className="mt-1 text-sm text-gray-500">
          使用中 {activePets.length} 隻
          {closedPets.length > 0 ? ` · 已關閉 ${closedPets.length} 隻` : ''}
        </p>
      </header>

      {actionError && (
        <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-xs text-red-600">
          {actionError}
        </p>
      )}
      {actionSuccess && (
        <p role="status" className="mb-4 rounded-xl bg-green-50 px-4 py-3 text-xs text-green-700">
          {actionSuccess}
        </p>
      )}

      {activePets.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xs font-bold text-gray-500">使用中</h2>
          {activePets.map((pet) => (
            <PetListCard
              key={pet.id}
              pet={pet}
              isActive={pet.id === activePet?.id}
              onSelect={() => handleSelectPet(pet.id)}
              onLeave={() => void handleLeave(pet.id, pet.name)}
              onClosePet={() => setCloseTarget(pet)}
              actionBusy={busyPetId === pet.id}
            />
          ))}
        </section>
      )}

      {closedPets.length > 0 && (
        <section className={`space-y-3 ${activePets.length > 0 ? 'mt-8' : ''}`}>
          <h2 className="text-xs font-bold text-gray-500">已關閉</h2>
          <p className="text-[10px] text-gray-400">
            已關閉的寵物不會出現在首頁，但仍可查看歷史紀錄；主要飼主可重新開啟
          </p>
          {closedPets.map((pet) => (
            <PetListCard
              key={pet.id}
              pet={pet}
              isActive={false}
              onSelect={() => {}}
              onViewRecords={() => navigate(`/pets/${pet.id}/records`)}
              onReopenPet={() => void handleReopen(pet)}
              actionBusy={busyPetId === pet.id}
            />
          ))}
        </section>
      )}

      <div className="mt-6">
        {showAddForm ? (
          <div className="space-y-3">
            <AddPetForm
              onSubmit={handleCreatePet}
              compact
              submitLabel="確認新增"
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
            新增另一隻寵物
          </button>
        )}
      </div>

      {closeTarget && (
        <ClosePetModal
          pet={closeTarget}
          open
          busy={busyPetId === closeTarget.id}
          onClose={() => setCloseTarget(null)}
          onConfirm={(reason, note) => void handleConfirmClose(reason, note)}
        />
      )}
    </div>
  );
}
