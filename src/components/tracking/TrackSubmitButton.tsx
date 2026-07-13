type TrackSubmitButtonProps = {
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
  label?: string;
  hint?: string;
};

export default function TrackSubmitButton({
  onClick,
  disabled,
  loading,
  label = '完成打卡',
  hint,
}: TrackSubmitButtonProps) {
  return (
    <>
      <button
        type="button"
        onClick={onClick}
        disabled={disabled || loading}
        className="mt-2 w-full rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 py-3.5 text-lg font-bold text-white shadow-lg transition-all hover:from-orange-600 hover:to-amber-600 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? '同步中…' : label}
      </button>
      {disabled && !loading && (
        <p className="mt-2 text-center text-[11px] text-gray-400">
          {hint ?? '請完成所有選項後再提交'}
        </p>
      )}
    </>
  );
}
