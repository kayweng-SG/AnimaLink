type SegmentOption<T extends string> = {
  id: T;
  label: string;
  icon?: string;
};

type SegmentedControlProps<T extends string> = {
  label: string;
  options: readonly SegmentOption<T>[];
  value: T | null;
  onChange: (id: T) => void;
  layout?: 'row' | 'grid';
};

export default function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  layout = 'row',
}: SegmentedControlProps<T>) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-bold text-gray-700">{label}</p>
      <div
        className={
          layout === 'grid'
            ? 'grid grid-cols-2 gap-1.5'
            : 'flex gap-1.5'
        }
      >
        {options.map((opt) => {
          const selected = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                if (value !== opt.id) onChange(opt.id);
              }}
              className={`flex items-center justify-center gap-1 rounded-lg border-2 py-2 text-sm font-medium transition-all active:scale-95 ${
                layout === 'grid' ? 'w-full' : 'flex-1'
              } ${
                selected
                  ? 'border-orange-500 bg-orange-50 text-orange-800'
                  : 'border-gray-100 bg-gray-50 text-gray-600 hover:border-orange-200'
              }`}
            >
              {opt.icon && <span aria-hidden>{opt.icon}</span>}
              <span className="text-xs">{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
