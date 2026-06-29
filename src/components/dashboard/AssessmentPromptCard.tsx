import { Link } from 'react-router-dom';

type AssessmentPromptCardProps = {
  petName: string;
  visible: boolean;
};

export default function AssessmentPromptCard({
  petName,
  visible,
}: AssessmentPromptCardProps) {
  if (!visible) return null;

  return (
    <section className="mb-4 animate-fade-in rounded-2xl border border-orange-200 bg-gradient-to-br from-orange-50 to-amber-50 p-4 shadow-sm">
      <p className="text-xs font-bold text-orange-600">建立行為基準線</p>
      <h2 className="mt-1 text-base font-black text-gray-900">
        為 {petName} 完成 C-BARQ 基準測驗
      </h2>
      <p className="mt-1 text-xs leading-relaxed text-gray-600">
        約 5–8 分鐘，分數由傳統演算法計算，完成後即可在儀表板查看性格雷達圖。
      </p>
      <Link
        to="/assessment"
        className="mt-4 block w-full rounded-xl bg-gray-900 py-3 text-center text-sm font-bold text-white shadow-md transition-all hover:bg-gray-800 active:scale-[0.98]"
      >
        開始基準測驗 →
      </Link>
    </section>
  );
}
