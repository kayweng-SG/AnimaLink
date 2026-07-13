import type { PetMbtiTribe, PetMbtiTypeCode } from '@/data/petMbtiMatrix';
import { getPetMbtiProfile, isPetMbtiTypeCode } from '@/data/petMbtiMatrix';
import { getPetMbtiIllustrationAlt } from '@/data/petMbtiIllustrations';

type PetMbtiTypeIllustrationProps = {
  typeCode: string | null | undefined;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
};

type TribeTheme = {
  bg: string;
  bgAccent: string;
  fur: string;
  furDark: string;
  nose: string;
  cheek: string;
};

const TRIBE_THEME: Record<PetMbtiTribe, TribeTheme> = {
  SJ: {
    bg: '#FEF3C7',
    bgAccent: '#FDE68A',
    fur: '#D97706',
    furDark: '#B45309',
    nose: '#78350F',
    cheek: '#FBBF24',
  },
  SP: {
    bg: '#FFEDD5',
    bgAccent: '#FED7AA',
    fur: '#EA580C',
    furDark: '#C2410C',
    nose: '#7C2D12',
    cheek: '#FB923C',
  },
  NT: {
    bg: '#E2E8F0',
    bgAccent: '#CBD5E1',
    fur: '#475569',
    furDark: '#334155',
    nose: '#1E293B',
    cheek: '#94A3B8',
  },
  NF: {
    bg: '#FCE7F3',
    bgAccent: '#FBCFE8',
    fur: '#DB2777',
    furDark: '#BE185D',
    nose: '#831843',
    cheek: '#F472B6',
  },
};

const SIZE_PX = { sm: 56, md: 120, lg: 176 } as const;

function resolveTheme(code: PetMbtiTypeCode): TribeTheme {
  const tribe = getPetMbtiProfile(code)?.tribe ?? 'SP';
  return TRIBE_THEME[tribe];
}

function DogBase({
  theme,
  earTilt = 0,
  mouth = 'smile',
}: {
  theme: TribeTheme;
  earTilt?: number;
  mouth?: 'smile' | 'neutral' | 'open';
}) {
  const mouthPath =
    mouth === 'open'
      ? 'M88 108 Q96 118 104 108'
      : mouth === 'neutral'
        ? 'M90 110 H102'
        : 'M90 110 Q96 115 102 110';

  return (
    <g>
      <ellipse cx="96" cy="118" rx="34" ry="28" fill={theme.fur} />
      <ellipse cx="96" cy="122" rx="22" ry="16" fill={theme.cheek} opacity="0.35" />
      <circle cx="96" cy="88" r="30" fill={theme.fur} />
      <ellipse
        cx="72"
        cy="72"
        rx="12"
        ry="18"
        fill={theme.furDark}
        transform={`rotate(${-18 + earTilt} 72 72)`}
      />
      <ellipse
        cx="120"
        cy="72"
        rx="12"
        ry="18"
        fill={theme.furDark}
        transform={`rotate(${18 - earTilt} 120 72)`}
      />
      <circle cx="84" cy="86" r="4" fill="#1F2937" />
      <circle cx="108" cy="86" r="4" fill="#1F2937" />
      <circle cx="85" cy="85" r="1.5" fill="#FFFFFF" />
      <circle cx="109" cy="85" r="1.5" fill="#FFFFFF" />
      <ellipse cx="96" cy="96" rx="7" ry="5" fill={theme.nose} />
      <path
        d={mouthPath}
        stroke={theme.nose}
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
    </g>
  );
}

function SceneByType({ code, theme }: { code: PetMbtiTypeCode; theme: TribeTheme }) {
  switch (code) {
    case 'ESTJ':
      return (
        <g>
          <rect x="28" y="58" width="44" height="64" rx="6" fill={theme.furDark} opacity="0.25" />
          <circle cx="50" cy="78" r="6" fill={theme.bgAccent} />
          <DogBase theme={theme} earTilt={4} mouth="neutral" />
          <path d="M130 70 L150 58 L150 82 Z" fill={theme.furDark} opacity="0.5" />
        </g>
      );
    case 'ISTJ':
      return (
        <g>
          <ellipse cx="96" cy="156" rx="40" ry="8" fill="#00000010" />
          <DogBase theme={theme} mouth="neutral" />
          <rect x="78" y="138" width="36" height="8" rx="4" fill={theme.furDark} opacity="0.35" />
        </g>
      );
    case 'ESFJ':
      return (
        <g>
          <DogBase theme={theme} earTilt={-6} mouth="open" />
          <path
            d="M140 120 Q160 100 170 115 Q160 125 140 120"
            fill="none"
            stroke={theme.fur}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle cx="62" cy="118" r="5" fill={theme.cheek} />
        </g>
      );
    case 'ISFJ':
      return (
        <g>
          <ellipse cx="96" cy="150" rx="52" ry="14" fill={theme.bgAccent} />
          <DogBase theme={theme} earTilt={2} />
          <ellipse cx="96" cy="132" rx="18" ry="10" fill={theme.cheek} opacity="0.45" />
        </g>
      );
    case 'ESTP':
      return (
        <g>
          <circle cx="150" cy="130" r="14" fill={theme.cheek} />
          <path d="M150 130 L150 118 M142 122 L158 122" stroke="#FFFFFF" strokeWidth="2" />
          <g transform="translate(8,-12) rotate(-8 96 96)">
            <DogBase theme={theme} earTilt={-8} mouth="open" />
          </g>
          <path
            d="M40 150 Q70 120 100 140"
            stroke={theme.furDark}
            strokeWidth="3"
            fill="none"
            opacity="0.4"
          />
        </g>
      );
    case 'ISTP':
      return (
        <g>
          <ellipse cx="130" cy="148" rx="20" ry="8" fill={theme.furDark} opacity="0.35" />
          <DogBase theme={theme} earTilt={6} mouth="neutral" />
          <ellipse cx="132" cy="142" rx="14" ry="6" fill={theme.cheek} />
        </g>
      );
    case 'ESFP':
      return (
        <g>
          <g transform="rotate(18 96 110)">
            <DogBase theme={theme} earTilt={-10} mouth="open" />
          </g>
          <path
            d="M40 60 L52 48 M160 50 L172 62"
            stroke={theme.cheek}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="44" cy="44" r="4" fill={theme.cheek} />
          <circle cx="168" cy="44" r="4" fill={theme.cheek} />
        </g>
      );
    case 'ISFP':
      return (
        <g>
          <ellipse cx="96" cy="148" rx="56" ry="16" fill={theme.bgAccent} />
          <g transform="translate(0,18) scale(0.92) translate(8,0)">
            <DogBase theme={theme} mouth="smile" />
          </g>
          <circle cx="150" cy="52" r="16" fill="#FDE047" opacity="0.7" />
        </g>
      );
    case 'ENTJ':
      return (
        <g>
          <ellipse cx="70" cy="150" rx="12" ry="6" fill={theme.furDark} opacity="0.25" />
          <ellipse cx="120" cy="150" rx="12" ry="6" fill={theme.furDark} opacity="0.25" />
          <DogBase theme={theme} earTilt={-4} />
          <path d="M88 64 L96 50 L104 64 Z" fill={theme.cheek} />
        </g>
      );
    case 'INTJ':
      return (
        <g>
          <rect x="44" y="52" width="18" height="10" rx="2" fill={theme.furDark} opacity="0.45" />
          <rect x="130" y="52" width="18" height="10" rx="2" fill={theme.furDark} opacity="0.45" />
          <DogBase theme={theme} mouth="neutral" />
          <circle
            cx="150"
            cy="90"
            r="10"
            fill={theme.bgAccent}
            stroke={theme.furDark}
            strokeWidth="2"
          />
        </g>
      );
    case 'ENTP':
      return (
        <g>
          <rect x="24" y="70" width="20" height="50" rx="4" fill={theme.furDark} opacity="0.3" />
          <circle cx="34" cy="82" r="4" fill={theme.bgAccent} />
          <DogBase theme={theme} earTilt={-6} mouth="open" />
          <path d="M118 100 L138 92" stroke={theme.furDark} strokeWidth="4" strokeLinecap="round" />
        </g>
      );
    case 'INTP':
      return (
        <g>
          <rect
            x="132"
            y="48"
            width="36"
            height="48"
            rx="4"
            fill="#BFDBFE"
            stroke={theme.furDark}
            strokeWidth="2"
          />
          <line x1="132" y1="64" x2="168" y2="64" stroke={theme.furDark} strokeWidth="2" opacity="0.3" />
          <circle cx="158" cy="78" r="5" fill={theme.cheek} />
          <DogBase theme={theme} mouth="neutral" />
        </g>
      );
    case 'ENFJ':
      return (
        <g>
          <path
            d="M96 150 C72 132 58 118 58 102 C58 88 74 82 96 96 C118 82 134 88 134 102 C134 118 120 132 96 150 Z"
            fill={theme.cheek}
            opacity="0.55"
          />
          <DogBase theme={theme} earTilt={-4} mouth="smile" />
        </g>
      );
    case 'INFJ':
      return (
        <g>
          <rect x="36" y="56" width="48" height="72" rx="6" fill={theme.furDark} opacity="0.2" />
          <DogBase theme={theme} earTilt={3} mouth="neutral" />
          <ellipse cx="60" cy="118" rx="6" ry="10" fill={theme.cheek} opacity="0.5" />
        </g>
      );
    case 'ENFP':
      return (
        <g>
          <ellipse cx="42" cy="148" rx="22" ry="10" fill="#86EFAC" opacity="0.55" />
          <ellipse cx="150" cy="152" rx="18" ry="8" fill="#86EFAC" opacity="0.45" />
          <g transform="translate(-6,0)">
            <DogBase theme={theme} earTilt={-8} mouth="open" />
          </g>
          <circle cx="38" cy="140" r="4" fill={theme.cheek} />
        </g>
      );
    case 'INFP':
      return (
        <g>
          <ellipse cx="58" cy="130" rx="16" ry="34" fill={theme.furDark} opacity="0.18" />
          <g transform="translate(14,6) scale(0.88)">
            <DogBase theme={theme} earTilt={8} mouth="neutral" />
          </g>
        </g>
      );
    default:
      return <DogBase theme={theme} />;
  }
}

/** PET-MBTI 16 型對應狗狗示意圖（內嵌 SVG，簡約溫暖風格）。 */
export default function PetMbtiTypeIllustration({
  typeCode,
  size = 'md',
  className = '',
}: PetMbtiTypeIllustrationProps) {
  if (!typeCode || !isPetMbtiTypeCode(typeCode)) {
    return (
      <div
        className={`flex items-center justify-center rounded-2xl bg-orange-50 text-2xl ${className}`}
        style={{ width: SIZE_PX[size], height: SIZE_PX[size] }}
        aria-hidden
      >
        🐕
      </div>
    );
  }

  const theme = resolveTheme(typeCode);
  const px = SIZE_PX[size];
  const alt = getPetMbtiIllustrationAlt(typeCode);

  return (
    <figure
      className={`overflow-hidden rounded-2xl shadow-sm ring-1 ring-black/5 ${className}`}
      style={{ width: px, height: px }}
    >
      <svg
        viewBox="0 0 192 192"
        width={px}
        height={px}
        role="img"
        aria-label={alt}
        className="block h-full w-full"
      >
        <defs>
          <linearGradient id={`pet-mbti-bg-${typeCode}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={theme.bg} />
            <stop offset="100%" stopColor={theme.bgAccent} />
          </linearGradient>
        </defs>
        <rect width="192" height="192" fill={`url(#pet-mbti-bg-${typeCode})`} />
        <circle cx="156" cy="36" r="20" fill="#FFFFFF" opacity="0.35" />
        <circle cx="36" cy="156" r="14" fill="#FFFFFF" opacity="0.25" />
        <SceneByType code={typeCode} theme={theme} />
        <rect x="8" y="8" width="40" height="18" rx="9" fill="#FFFFFF" opacity="0.85" />
        <text
          x="28"
          y="20"
          textAnchor="middle"
          fontSize="9"
          fontWeight="700"
          fill={theme.furDark}
          fontFamily="system-ui, sans-serif"
        >
          {typeCode}
        </text>
      </svg>
      <figcaption className="sr-only">{alt}</figcaption>
    </figure>
  );
}
