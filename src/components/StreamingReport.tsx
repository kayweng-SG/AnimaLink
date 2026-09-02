import { useEffect, useState } from 'react';

export type StreamingReportSection = {
  heading: string;
  body: string;
};

type StreamingReportProps = {
  petName: string;
  /** 僅在問卷完成後設為 true，才觸發非同步報告流程 */
  isActive: boolean;
  /** 分段洞察內容（優先使用） */
  sections?: StreamingReportSection[] | null;
  /** 完整深度敘述（無 sections 時的 fallback） */
  streamingText?: string | null;
  mbtiType?: string | null;
  titleZh?: string | null;
  behavioralTraitsZh?: string | null;
  /** 自訂報告標題（預設 PET-MBTI 洞察報告） */
  reportTitle?: string;
};

type SectionProgress = {
  heading: string;
  body: string;
  isComplete: boolean;
};

/**
 * 測驗報告串流區塊（客戶端打字機效果）。
 *
 * ## Pipeline 對齊說明（100-ai-pipeline-cost）
 * - **Step 1 分數：** 由 `finalizeCBarqScores` / `derivePetMbtiFromCBarq` 等純 TS 完成，本元件不參與計分。
 * - **Step 2 標籤：** 目前 PET-MBTI 由規則推導，不經 LLM。
 * - **Step 3 文案（現況）：** `isActive` 後以矩陣／規則文案（`sections` / `streamingText`）做**本地模擬串流**，
 *   **不呼叫** LLM API，也不改寫資料庫分數。
 * - **Step 3 目標：** 未來改接 Edge SSE（`stream: true`）旗艦模型；接線前保持本 mock，避免 Token 成本與分數污染。
 */
export default function StreamingReport({
  petName,
  isActive,
  sections,
  streamingText,
  mbtiType,
  titleZh,
  behavioralTraitsZh,
  reportTitle = 'PET-MBTI 洞察報告',
}: StreamingReportProps) {
  const [sectionProgress, setSectionProgress] = useState<SectionProgress[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);

  useEffect(() => {
    if (!isActive) {
      setSectionProgress([]);
      setIsStreaming(false);
      return;
    }

    let cancelled = false;

    async function runMockStream() {
      setIsStreaming(true);
      setSectionProgress([]);

      const typeLabel = mbtiType && titleZh ? `${mbtiType}「${titleZh}」` : 'PET-MBTI';
      const traits =
        behavioralTraitsZh ??
        `${petName} 展現出穩定的行為特質，建議持續觀察並配合日常節奏互動。`;

      const reportSections: StreamingReportSection[] = (
        sections && sections.length > 0
          ? sections
          : streamingText
            ? streamingText.split(/\n\n+/).map((block, index) => {
                const newline = block.indexOf('\n');
                if (newline > 0) {
                  return {
                    heading: block.slice(0, newline).trim(),
                    body: block.slice(newline + 1).trim(),
                  };
                }
                return { heading: `段落 ${index + 1}`, body: block.trim() };
              })
            : [
                {
                  heading: '類型總覽',
                  body: `${petName} 的 PET-MBTI 類型為 ${typeLabel}。${traits}`,
                },
                {
                  heading: '說明',
                  body: '此分析僅描述寵物本身行為特質，不涉及飼主性格。',
                },
              ]
      ).filter((section) => section.heading !== '寵物心聲');

      const completed: SectionProgress[] = [];

      try {
        for (const section of reportSections) {
          if (cancelled) return;

          for (let i = 0; i <= section.body.length; i++) {
            if (cancelled) return;
            const partial: SectionProgress = {
              heading: section.heading,
              body: section.body.slice(0, i),
              isComplete: i === section.body.length,
            };
            setSectionProgress([...completed, partial]);
            await new Promise((resolve) => window.setTimeout(resolve, 18));
          }

          completed.push({
            heading: section.heading,
            body: section.body,
            isComplete: true,
          });
          setSectionProgress([...completed]);
        }
      } finally {
        if (!cancelled) setIsStreaming(false);
      }
    }

    void runMockStream();

    return () => {
      cancelled = true;
    };
  }, [
    isActive,
    petName,
    sections,
    streamingText,
    mbtiType,
    titleZh,
    behavioralTraitsZh,
  ]);

  if (!isActive) {
    return null;
  }

  return (
    <section
      className="animate-fade-in mx-auto mt-6 w-full max-w-xs rounded-2xl border border-orange-100 bg-white/90 p-4 text-left shadow-sm backdrop-blur-sm"
      aria-live="polite"
      aria-busy={isStreaming}
    >
      <div className="mb-3 flex items-center gap-2">
        <span className="text-base" aria-hidden>
          ✨
        </span>
        <h3 className="text-sm font-bold text-orange-800">{reportTitle}</h3>
        {isStreaming && (
          <span className="ml-auto text-[10px] font-bold text-orange-500">
            串流中…
          </span>
        )}
      </div>

      <div className="min-h-[4.5rem] space-y-4">
        {sectionProgress.length === 0 && isStreaming && (
          <p className="text-sm text-gray-400">正在生成洞察報告…</p>
        )}

        {sectionProgress.map((section, index) => {
          const isLast = index === sectionProgress.length - 1;
          const showCursor = isStreaming && isLast && !section.isComplete;

          return (
            <article
              key={`${section.heading}-${index}`}
              className="border-b border-orange-50 pb-4 last:border-b-0 last:pb-0"
            >
              <h4 className="text-[11px] font-bold tracking-wide text-orange-700">
                {section.heading}
              </h4>
              <p
                className={`mt-1.5 text-sm leading-relaxed text-gray-700 ${
                  section.heading === '寵物心聲' ? 'italic text-gray-600' : ''
                }`}
              >
                {section.body}
                {showCursor && (
                  <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-orange-400 align-middle" />
                )}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
