import { Link } from 'react-router-dom';
import type { BenchmarkKnowledgeHint } from '@/lib/benchmark/getBenchmarkKnowledgeHint';

type BenchmarkKnowledgeHintCardProps = {
  hint: BenchmarkKnowledgeHint;
};

export default function BenchmarkKnowledgeHintCard({
  hint,
}: BenchmarkKnowledgeHintCardProps) {
  const chatHref = `/chat?prompt=${encodeURIComponent(hint.chatPrompt)}`;

  return (
    <div className="mt-2 rounded-xl border border-emerald-100 bg-emerald-50/80 px-3 py-2.5">
      <p className="text-[11px] font-bold text-emerald-800">{hint.title}</p>
      <p className="mt-1 text-[10px] leading-relaxed text-emerald-900/80">
        {hint.body}
      </p>
      <Link
        to={chatHref}
        className="mt-2 inline-flex text-[10px] font-bold text-emerald-700 underline-offset-2 hover:underline"
      >
        向 AI 諮詢更多 →
      </Link>
    </div>
  );
}
