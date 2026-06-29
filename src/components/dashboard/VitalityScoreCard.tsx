type VitalityScoreCardProps = {
  vitalityIndex: number | null;
  anxietyScore: number | null;
  hasAssessment: boolean;
};

export default function VitalityScoreCard({
  vitalityIndex,
  anxietyScore,
  hasAssessment,
}: VitalityScoreCardProps) {
  return (
    <section className="mb-4 rounded-2xl border border-orange-100 bg-white/90 p-4 shadow-sm">
      <p className="text-xs font-medium text-gray-400">生理與情緒綜合指數</p>
      {hasAssessment && vitalityIndex != null && anxietyScore != null ? (
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-orange-50 px-3 py-2.5">
            <p className="text-[10px] font-bold text-orange-600">活力</p>
            <p className="text-2xl font-black text-orange-700">{vitalityIndex}</p>
            <p className="text-[10px] text-orange-500/80">/ 10</p>
          </div>
          <div className="rounded-xl bg-amber-50 px-3 py-2.5">
            <p className="text-[10px] font-bold text-amber-700">焦慮</p>
            <p className="text-2xl font-black text-amber-800">{anxietyScore}</p>
            <p className="text-[10px] text-amber-600/80">/ 10 · 越低越穩定</p>
          </div>
        </div>
      ) : (
        <>
          <p className="mt-2 text-3xl font-black text-gray-300">—</p>
          <p className="mt-1 text-xs text-gray-400">
            完成基準測驗後，將顯示活力／焦慮綜合指數
          </p>
        </>
      )}
    </section>
  );
}
