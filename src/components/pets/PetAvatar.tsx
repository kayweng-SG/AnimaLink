import { useMemo } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { resolvePetAvatarPublicUrl } from '@/lib/pets/petAvatarStorage';

export type PetAvatarSize = 'xs' | 'sm' | 'md' | 'lg';

type PetAvatarProps = {
  name: string;
  avatarUrl?: string | null;
  size?: PetAvatarSize;
  className?: string;
  grayscale?: boolean;
  cacheKey?: string | number | null;
};

const SIZE_CLASS: Record<PetAvatarSize, string> = {
  xs: 'h-7 w-7 rounded-lg text-sm',
  sm: 'h-11 w-11 rounded-xl text-xl',
  md: 'h-12 w-12 rounded-xl text-2xl',
  lg: 'h-16 w-16 rounded-2xl text-3xl',
};

export default function PetAvatar({
  name,
  avatarUrl,
  size = 'sm',
  className = '',
  grayscale = false,
  cacheKey,
}: PetAvatarProps) {
  const { supabase } = useAuth();

  const imageUrl = useMemo(() => {
    if (!supabase) return null;
    return resolvePetAvatarPublicUrl(supabase, avatarUrl, cacheKey);
  }, [supabase, avatarUrl, cacheKey]);

  const sizeClass = SIZE_CLASS[size];
  const fallback = name.trim().charAt(0) || '🐕';

  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={`${name} 的頭像`}
        className={`shrink-0 object-cover ${sizeClass} ${
          grayscale ? 'grayscale' : ''
        } ${className}`}
      />
    );
  }

  return (
    <div
      className={`flex shrink-0 items-center justify-center bg-gradient-to-br from-orange-100 to-amber-50 font-black text-orange-700 ${sizeClass} ${
        grayscale ? 'grayscale opacity-80' : ''
      } ${className}`}
      aria-hidden
    >
      {fallback.length === 1 ? fallback : '🐕'}
    </div>
  );
}
