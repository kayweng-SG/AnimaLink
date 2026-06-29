type MoodEmojiItem = {
  value: number;
  icon: string;
  label: string;
};

type MoodEmojiRowProps = {
  label: string;
  items: readonly MoodEmojiItem[];
  value: number | null;
  onChange: (value: number) => void;
};

export default function MoodEmojiRow({
  label,
  items,
  value,
  onChange,
}: MoodEmojiRowProps) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-bold text-gray-700">{label}</p>
      <div className="flex justify-between gap-1">
        {items.map((item) => {
          const selected = value === item.value;
          return (
            <button
              key={item.value}
              type="button"
              title={item.label}
              onClick={() => onChange(item.value)}
              className={`flex flex-1 flex-col items-center rounded-xl border-2 py-2 transition-all active:scale-95 ${
                selected
                  ? 'border-orange-500 bg-orange-50 shadow-sm'
                  : 'border-gray-100 bg-white hover:border-orange-200'
              }`}
            >
              <span className="text-xl" aria-hidden>
                {item.icon}
              </span>
              <span className="mt-0.5 text-[9px] font-bold text-gray-600">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
