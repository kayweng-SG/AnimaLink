import AddPetForm from '@/components/pets/AddPetForm';
import type { PetProfileUpdateInput } from '@/lib/petProfile/petProfileService';

type NoPetOnboardingProps = {
  onCreatePet: (input: PetProfileUpdateInput) => Promise<void>;
  title?: string;
  description?: string;
};

export default function NoPetOnboarding({
  onCreatePet,
  title = '還沒有寵物檔案',
  description = '先建立第一隻寵物，即可開始打卡、測驗與智能諮詢。',
}: NoPetOnboardingProps) {
  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-gradient-to-br from-orange-50 via-amber-50/80 to-white px-6 pb-8 pt-10">
      <header className="mb-6 text-center">
        <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-[1.5rem] bg-gradient-to-tr from-orange-500 to-amber-400 text-4xl shadow-lg">
          🐾
        </div>
        <h1 className="text-xl font-black text-gray-900">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-gray-500">{description}</p>
      </header>

      <AddPetForm onSubmit={onCreatePet} submitLabel="建立第一隻寵物" />
    </div>
  );
}
