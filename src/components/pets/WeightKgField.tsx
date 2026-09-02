type WeightKgFieldProps = {
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  label?: string;
  id?: string;
};

const MIN_KG = 0.5;
const MAX_KG = 80;
const STEP_KG = 0.5;
export const DEFAULT_WEIGHT_KG = '5';

function formatOption(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

function buildWeightOptions(): string[] {
  const options: string[] = [];
  for (let n = MIN_KG; n <= MAX_KG + 1e-9; n += STEP_KG) {
    options.push(formatOption(Math.round(n * 2) / 2));
  }
  return options;
}

const WEIGHT_OPTIONS = buildWeightOptions();

function normalizeToOption(value: string): string {
  const n = parseFloat(value);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_WEIGHT_KG;
  const snapped = formatOption(Math.round(n * 2) / 2);
  if (WEIGHT_OPTIONS.includes(snapped)) return snapped;
  return DEFAULT_WEIGHT_KG;
}

export default function WeightKgField({
  value,
  onChange,
  required = false,
  label = '體重（kg）',
  id = 'pet-weight-kg',
}: WeightKgFieldProps) {
  const selected = normalizeToOption(value);

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-bold text-gray-500">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </label>
      <div className="relative">
        <select
          id={id}
          required={required}
          value={selected}
          onChange={(e) => onChange(e.target.value)}
          className="w-full appearance-none rounded-xl border border-gray-200 bg-white px-4 py-2.5 pr-10 text-sm outline-none focus:ring-2 focus:ring-orange-500"
        >
          {WEIGHT_OPTIONS.map((kg) => (
            <option key={kg} value={kg}>
              {kg} kg
            </option>
          ))}
        </select>
        <span
          className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-gray-400"
          aria-hidden
        >
          ▾
        </span>
      </div>
      <p className="mt-1 text-[10px] text-gray-400">
        預設 5 kg，可上下拉選（每次 0.5 kg）
      </p>
    </div>
  );
}
