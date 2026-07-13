type ColorOption = {
  id: string;
  className: string;
  label: string;
};

type ColorDotSelectorProps = {
  label: string;
  options: readonly ColorOption[];
  value: string | null;
  onChange: (id: string) => void;
};

export default function ColorDotSelector({
  label,
  options,
  value,
  onChange,
}: ColorDotSelectorProps) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-bold text-gray-700">{label}</p>
      <div className="flex justify-between gap-3 px-1">
        {options.map((opt) => {
          const selected = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              title={opt.label}
              aria-label={opt.label}
              onClick={() => {
                if (value !== opt.id) onChange(opt.id);
              }}
              className={`h-10 w-10 rounded-full shadow-inner transition-all active:scale-95 ${opt.className} ${
                selected
                  ? 'scale-110 ring-4 ring-orange-400 ring-offset-2'
                  : 'ring-1 ring-black/10 hover:scale-105'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}
