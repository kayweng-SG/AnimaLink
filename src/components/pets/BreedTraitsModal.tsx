import type { BreedTraitsProfile } from '@/data/breedTraits';

type BreedTraitsModalProps = {
  profile: BreedTraitsProfile | null;
  open: boolean;
  onClose: () => void;
};

export default function BreedTraitsModal({
  profile,
  open,
  onClose,
}: BreedTraitsModalProps) {
  if (!open || !profile) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="breed-traits-title"
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wide text-orange-500">
              犬種特徵
            </p>
            <h2
              id="breed-traits-title"
              className="text-base font-black text-gray-900"
            >
              {profile.breedLabel}
            </h2>
            <p className="mt-0.5 text-[11px] text-gray-500">{profile.group}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-full border border-gray-200 px-2.5 py-1 text-[10px] font-bold text-gray-500"
          >
            關閉
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {profile.sections.map((section) => (
            <section
              key={section.title}
              className="rounded-2xl border border-orange-100/80 bg-orange-50/30 px-3.5 py-3"
            >
              <h3 className="text-xs font-bold text-gray-800">{section.title}</h3>
              <p className="mt-1.5 text-[11px] leading-relaxed text-gray-600">
                {section.body}
              </p>
            </section>
          ))}
        </div>

        <p className="mt-4 text-[10px] leading-relaxed text-gray-400">
          以上為品種常見特徵參考，實際個體仍會因成長環境、訓練與健康狀況而有所不同。
        </p>
      </div>
    </div>
  );
}
