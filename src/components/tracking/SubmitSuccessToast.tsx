import { Link } from 'react-router-dom';

type SubmitSuccessToastProps = {
  message: string;
  petName: string;
  onRecordAgain: () => void;
  nextPet?: { id: string; name: string } | null;
  onCheckInNextPet?: () => void;
};

export default function SubmitSuccessToast({
  message,
  petName,
  onRecordAgain,
  nextPet,
  onCheckInNextPet,
}: SubmitSuccessToastProps) {
  const showNextPet = nextPet && onCheckInNextPet;

  return (
    <div
      role="status"
      className="animate-fade-in rounded-2xl border border-green-200 bg-green-50 p-5 text-center shadow-sm"
    >
      <p className="text-3xl" aria-hidden>
        🎉
      </p>
      <p className="mt-2 text-base font-bold text-green-800">{message}</p>
      <p className="mt-1 text-xs text-green-700">{petName} 的紀錄已同步至雲端</p>
      <div className="mt-4 flex flex-col gap-2">
        {showNextPet && (
          <button
            type="button"
            onClick={onCheckInNextPet}
            className="w-full rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-white hover:bg-orange-600"
          >
            為 {nextPet.name} 打卡 →
          </button>
        )}
        <Link
          to="/"
          className="block w-full rounded-xl bg-gray-900 py-2.5 text-sm font-bold text-white hover:bg-gray-800"
        >
          查看今日總覽
        </Link>
        <button
          type="button"
          onClick={onRecordAgain}
          className="w-full rounded-xl border border-green-300 bg-white py-2.5 text-sm font-bold text-green-800 hover:bg-green-100"
        >
          再為 {petName} 記一筆
        </button>
        <Link
          to="/track"
          className="block w-full rounded-xl border border-gray-200 bg-white py-2.5 text-sm font-bold text-gray-600 hover:bg-gray-50"
        >
          返回打卡首頁
        </Link>
      </div>
    </div>
  );
}
