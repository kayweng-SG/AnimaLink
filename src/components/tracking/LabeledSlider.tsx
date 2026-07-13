type LabeledSliderProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
  /** 滑桿下方顯示時間刻度（預設開啟） */
  showTicks?: boolean;
};

function buildSliderTicks(min: number, max: number, step: number): number[] {
  const ticks = new Set<number>([min, max]);
  const segmentCount = max - min <= 45 ? 4 : 5;

  for (let i = 1; i < segmentCount; i += 1) {
    const raw = min + ((max - min) * i) / segmentCount;
    const snapped = Math.round(raw / step) * step;
    ticks.add(Math.min(max, Math.max(min, snapped)));
  }

  return [...ticks].sort((a, b) => a - b);
}

function tickPositionPercent(value: number, min: number, max: number): number {
  if (max === min) return 0;
  return ((value - min) / (max - min)) * 100;
}

function tickLabelAlign(percent: number): string {
  if (percent <= 8) return 'translate-x-0 text-left';
  if (percent >= 92) return '-translate-x-full text-right';
  return '-translate-x-1/2 text-center';
}

function formatTickLabel(value: number, unit: string): string {
  const trimmed = unit.trim();
  if (trimmed === '分鐘' || trimmed === '分') return `${value}分`;
  if (trimmed) return `${value}${trimmed}`;
  return String(value);
}

export default function LabeledSlider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
  showTicks = true,
}: LabeledSliderProps) {
  const percent = ((value - min) / (max - min)) * 100;
  const ticks = showTicks ? buildSliderTicks(min, max, step) : [];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-bold text-gray-700">{label}</p>
        <p className="rounded-full bg-orange-100 px-3 py-1 text-sm font-black text-orange-700 transition-all">
          {value}
          {unit}
        </p>
      </div>

      <div className="relative px-0.5">
        <div className="relative h-2 overflow-visible rounded-full bg-gray-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-orange-400 to-amber-500 transition-all duration-150"
            style={{ width: `${percent}%` }}
          />
          {showTicks &&
            ticks.map((tick) => {
              const tickPercent = tickPositionPercent(tick, min, max);
              return (
                <div
                  key={tick}
                  className="pointer-events-none absolute top-0 h-full w-px -translate-x-1/2 bg-gray-300/80"
                  style={{ left: `${tickPercent}%` }}
                  aria-hidden
                />
              );
            })}
        </div>

        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="absolute inset-x-0 top-0 h-2 w-full cursor-pointer opacity-0"
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
          aria-label={label}
        />

        {showTicks && (
          <div className="relative mt-2 h-5">
            {ticks.map((tick) => {
              const tickPercent = tickPositionPercent(tick, min, max);
              const isActive = tick === value;
              return (
                <div
                  key={`label-${tick}`}
                  className={`absolute top-0 ${tickLabelAlign(tickPercent)}`}
                  style={{ left: `${tickPercent}%` }}
                >
                  <span
                    className={`whitespace-nowrap text-[10px] font-medium leading-none ${
                      isActive
                        ? 'font-bold text-orange-600'
                        : 'text-gray-400'
                    }`}
                  >
                    {formatTickLabel(tick, unit)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
