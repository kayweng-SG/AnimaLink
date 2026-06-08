import { useEffect, useState } from 'react';

type StreamingReportProps = {
  petName: string;
  /** 僅在問卷完成後設為 true，才觸發非同步報告流程 */
  isActive: boolean;
};

/**
 * AI 串流報告區塊。
 * 靜態掛載時不呼叫任何 AI API；僅在 isActive === true 時啟動。
 * 正式環境將改為 SSE 連線至後端 LLM 端點。
 */
export default function StreamingReport({
  petName,
  isActive,
}: StreamingReportProps) {
  const [reportText, setReportText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);

  useEffect(() => {
    if (!isActive) {
      setReportText('');
      setIsStreaming(false);
      return;
    }

    let cancelled = false;

    async function runMockStream() {
      setIsStreaming(true);
      setReportText('');

      const fullReport =
        `根據 PET-MBTI 科學量表，${petName} 展現出高度的環境適應力與社交好奇心。` +
        `建議飼主每日安排 15 分鐘嗅聞遊戲，協助穩定能量釋放。` +
        `此分析僅描述寵物本身行為特質，不涉及飼主性格。`;

      try {
        for (let i = 0; i < fullReport.length; i++) {
          if (cancelled) return;
          await new Promise((resolve) => window.setTimeout(resolve, 22));
          setReportText(fullReport.slice(0, i + 1));
        }
      } finally {
        if (!cancelled) setIsStreaming(false);
      }
    }

    runMockStream();

    return () => {
      cancelled = true;
    };
  }, [isActive, petName]);

  if (!isActive) {
    return null;
  }

  return (
    <section
      className="animate-fade-in mx-auto mt-6 w-full max-w-xs rounded-2xl border border-orange-100 bg-white/90 p-4 text-left shadow-sm backdrop-blur-sm"
      aria-live="polite"
      aria-busy={isStreaming}
    >
      <div className="mb-2 flex items-center gap-2">
        <span className="text-base" aria-hidden>
          ✨
        </span>
        <h3 className="text-sm font-bold text-orange-800">AI 行為洞察報告</h3>
        {isStreaming && (
          <span className="ml-auto text-[10px] font-bold text-orange-500">
            串流中…
          </span>
        )}
      </div>
      <p className="min-h-[4.5rem] text-sm leading-relaxed text-gray-700">
        {reportText}
        {isStreaming && (
          <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-orange-400 align-middle" />
        )}
      </p>
    </section>
  );
}
