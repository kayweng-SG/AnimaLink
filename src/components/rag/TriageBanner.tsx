import type { TriageTone } from '@/lib/triage/triageBanner';

const TONE_CLASS: Record<TriageTone, string> = {
  red: 'border-red-200 bg-red-50 text-red-900',
  yellow: 'border-amber-200 bg-amber-50 text-amber-950',
  green: 'border-emerald-100 bg-emerald-50/80 text-emerald-800',
};

const BADGE_CLASS: Record<TriageTone, string> = {
  red: 'bg-red-600 text-white',
  yellow: 'bg-amber-500 text-white',
  green: 'bg-emerald-600 text-white',
};

type TriageBannerProps = {
  tone: TriageTone;
  badge: string;
  title: string;
  detail?: string;
};

export default function TriageBanner({
  tone,
  badge,
  title,
  detail,
}: TriageBannerProps) {
  const compact = tone === 'green' && !detail?.trim();

  return (
    <div
      className={`rounded-xl border px-2.5 py-2 ${TONE_CLASS[tone]}`}
      role={tone === 'red' ? 'alert' : 'status'}
    >
      <div className="flex items-center gap-2">
        <span
          className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-black tracking-wide ${BADGE_CLASS[tone]}`}
        >
          {badge}
        </span>
        <p className={`text-xs font-bold ${compact ? '' : 'leading-snug'}`}>
          {title}
        </p>
      </div>
      {detail?.trim() ? (
        <p className="mt-1.5 whitespace-pre-wrap text-[11px] leading-relaxed opacity-90">
          {detail.trim()}
        </p>
      ) : null}
    </div>
  );
}
