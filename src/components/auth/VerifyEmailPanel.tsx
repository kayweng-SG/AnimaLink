type VerifyEmailPanelProps = {
  email: string;
  title?: string;
  description?: string;
  onResend?: () => void;
  isResending?: boolean;
  className?: string;
};

export default function VerifyEmailPanel({
  email,
  title = '驗證電子郵件',
  description = '請至信箱點擊驗證連結，完成後即可登入使用 AnimaLink。',
  onResend,
  isResending = false,
  className = '',
}: VerifyEmailPanelProps) {
  return (
    <div
      className={`w-full rounded-2xl border border-amber-200 bg-amber-50/80 p-5 shadow-sm ${className}`}
    >
      <p className="text-center text-xs font-bold text-amber-800">{title}</p>
      <p className="mt-3 text-center text-sm leading-relaxed text-gray-700">
        我們已寄送驗證信至
        <br />
        <span className="font-bold text-gray-900">{email}</span>
      </p>
      <p className="mt-3 text-center text-[11px] leading-relaxed text-gray-500">
        {description}
      </p>
      {onResend && (
        <button
          type="button"
          disabled={isResending}
          onClick={onResend}
          className="mt-4 w-full rounded-xl border border-amber-300 bg-white py-2.5 text-xs font-bold text-amber-800 disabled:opacity-50"
        >
          {isResending ? '寄送中…' : '重新寄送驗證信'}
        </button>
      )}
    </div>
  );
}
