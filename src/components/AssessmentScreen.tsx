type AssessmentScreenProps = {
  assessmentId: string;
  petName: string;
  onExit?: () => void;
};

export default function AssessmentScreen({
  assessmentId,
  petName,
  onExit,
}: AssessmentScreenProps) {
  return (
    <div className="flex h-full flex-1 flex-col bg-[#FAFAFA]">
      <header className="flex items-center justify-between border-b border-gray-100 bg-white px-5 py-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-100 text-xl">
            👨‍⚕️
          </div>
          <div>
            <h1 className="text-sm font-bold text-gray-800">PET-MBTI 問卷</h1>
            <p className="text-[10px] font-bold text-green-500">● 進行中</p>
          </div>
        </div>
        {onExit && (
          <button
            type="button"
            onClick={onExit}
            className="rounded-full bg-gray-100 px-3 py-1.5 text-[10px] font-bold text-gray-500 hover:bg-gray-200"
          >
            離開
          </button>
        )}
      </header>

      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <p className="mb-2 text-xs font-bold uppercase tracking-widest text-orange-500">
          下一階段
        </p>
        <h2 className="text-xl font-black text-gray-900">
          準備解讀 {petName} 的行為密碼
        </h2>
        <p className="mt-3 max-w-xs text-sm leading-relaxed text-gray-500">
          測驗紀錄已建立（ID: {assessmentId.slice(0, 8)}…）。
          問卷流程將於此畫面接續開發。
        </p>
        <div className="mt-8 w-full max-w-xs rounded-2xl border border-orange-100 bg-white p-4 text-left shadow-sm">
          <p className="text-xs text-gray-400">目前進度</p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100">
            <div className="h-full w-[8%] rounded-full bg-gradient-to-r from-orange-400 to-amber-500" />
          </div>
          <p className="mt-2 text-[11px] font-medium text-gray-500">1 / 24 題（預覽）</p>
        </div>
      </div>
    </div>
  );
}
