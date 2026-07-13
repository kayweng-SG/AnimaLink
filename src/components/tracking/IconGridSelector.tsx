type IconGridItem = {
  id: number | string;
  icon: string;
  label: string;
};

type IconGridSelectorProps = {
  label: string;
  items: readonly IconGridItem[];
  value: number | string | null;
  onChange: (id: number | string) => void;
  columns?: number;
};

export default function IconGridSelector({
  label,
  items,
  value,
  onChange,
  columns = 5,
}: IconGridSelectorProps) {
  const gridClass =
    columns === 5
      ? 'grid-cols-5'
      : columns === 4
        ? 'grid-cols-4'
        : 'grid-cols-3';

  return (
    <div className="space-y-2">
      <p className="text-sm font-bold text-gray-700">{label}</p>
      <div className={`grid ${gridClass} gap-1.5`}>
        {items.map((item) => {
          const itemId = Number(item.id);
          const selected = value != null && Number(value) === itemId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (!selected) onChange(itemId);
              }}
              className={`flex flex-col items-center justify-center rounded-xl border-2 py-3 transition-all active:scale-95 ${
                selected
                  ? 'scale-105 border-orange-500 bg-orange-50 shadow-sm'
                  : 'border-gray-100 bg-gray-50 hover:border-orange-200'
              }`}
            >
              <span className="mb-1 text-2xl" aria-hidden>
                {item.icon}
              </span>
              <span className="text-[10px] font-bold text-gray-700">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
