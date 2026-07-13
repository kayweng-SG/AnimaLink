import { POOP_MOODS } from '@/data/trackingFormOptions';
import { getPoopMoodNarrative } from '@/data/poopMoodReference';
import type { PoopMoodId } from '@/lib/tracking/poopFormState';

type PoopMoodSelectorProps = {
  value: PoopMoodId | null;
  onChange: (id: PoopMoodId) => void;
  compact?: boolean;
};

export default function PoopMoodSelector({
  value,
  onChange,
  compact = false,
}: PoopMoodSelectorProps) {
  const narrative = value ? getPoopMoodNarrative(value) : null;

  return (
    <div className="space-y-3">
      <p className="text-sm font-bold text-gray-700">4. 排便狀態？</p>
      <p className="text-[10px] leading-relaxed text-gray-500">
        依狗狗排便時的動作與過程，選擇最接近的狀態
      </p>

      <div className="space-y-2">
        {POOP_MOODS.map((mood) => {
          const selected = value === mood.id;
          return (
            <button
              key={mood.id}
              type="button"
              onClick={() => {
                if (value !== mood.id) onChange(mood.id);
              }}
              className={`w-full rounded-xl border-2 px-3 py-2.5 text-left transition-all active:scale-[0.99] ${
                selected
                  ? 'border-orange-500 bg-orange-50 shadow-sm'
                  : 'border-gray-100 bg-gray-50 hover:border-orange-200'
              }`}
            >
              <div className="flex items-start gap-2">
                <span className="text-lg leading-none" aria-hidden>
                  {mood.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-xs font-bold ${
                      selected ? 'text-orange-800' : 'text-gray-800'
                    }`}
                  >
                    {mood.label}
                  </p>
                  <p className="mt-0.5 text-[10px] text-gray-500">{mood.hint}</p>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {narrative && (
        <div
          className={`rounded-xl border p-3 ${
            narrative.urgentCare
              ? 'border-red-200 bg-red-50/80'
              : 'border-orange-100 bg-orange-50/40'
          }`}
        >
          {narrative.urgentCare && (
            <p className="mb-2 text-[10px] font-bold text-red-700">
              ⚠️ 若持續整天或伴隨頻繁哀鳴，請立刻送醫檢查
            </p>
          )}
          <dl className={`space-y-2 ${compact ? 'text-[10px]' : 'text-xs'}`}>
            <div>
              <dt className="font-bold text-gray-700">動作描述</dt>
              <dd className="mt-0.5 leading-relaxed text-gray-600">
                {narrative.action}
              </dd>
            </div>
            <div>
              <dt className="font-bold text-gray-700">排便過程</dt>
              <dd className="mt-0.5 leading-relaxed text-gray-600">
                {narrative.process}
              </dd>
            </div>
            <div>
              <dt className="font-bold text-gray-700">狀態解析</dt>
              <dd className="mt-0.5 leading-relaxed text-gray-600">
                {narrative.insight}
              </dd>
            </div>
          </dl>
        </div>
      )}
    </div>
  );
}
