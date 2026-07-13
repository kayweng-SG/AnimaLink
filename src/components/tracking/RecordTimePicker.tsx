type RecordTimePickerProps = {
  value: string;
  onChange: (value: string) => void;
  onResetToNow: () => void;
  error?: string | null;
};

export default function RecordTimePicker({
  value,
  onChange,
  onResetToNow,
  error,
}: RecordTimePickerProps) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-gray-50/80 p-3">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor="record-datetime" className="text-xs font-bold text-gray-700">
          紀錄時間
        </label>
        <button
          type="button"
          onClick={onResetToNow}
          className="text-[10px] font-bold text-orange-600 hover:text-orange-700"
        >
          使用現在時間
        </button>
      </div>
      <input
        id="record-datetime"
        type="datetime-local"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-orange-500"
      />
      <p className="mt-1.5 text-[10px] text-gray-400">
        預設為現在，可調整為實際發生時間（補登昨日紀錄）
      </p>
      {error && (
        <p role="alert" className="mt-1 text-[10px] text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
