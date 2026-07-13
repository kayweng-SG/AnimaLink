import { useEffect, useRef, useState } from 'react';
import PetAvatar from '@/components/pets/PetAvatar';
import { useAuth } from '@/hooks/useAuth';
import {
  removePetAvatar,
  uploadPetAvatar,
} from '@/lib/pets/petAvatarStorage';
import { validatePetAvatarFile } from '@/lib/pets/validatePetAvatarFile';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';

type PetAvatarUploadFieldProps = {
  petId: string;
  petName: string;
  avatarUrl: string | null;
  onAvatarChange: (avatarUrl: string | null) => void;
  onUploaded?: () => void;
};

export default function PetAvatarUploadField({
  petId,
  petName,
  avatarUrl,
  onAvatarChange,
  onUploaded,
}: PetAvatarUploadFieldProps) {
  const { supabase } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [cacheKey, setCacheKey] = useState(() => Date.now());

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleSelectFile = async (file: File | null) => {
    if (!file || !supabase) return;

    const validationError = validatePetAvatarFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    setBusy(true);
    setError(null);

    const localPreview = URL.createObjectURL(file);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return localPreview;
    });

    try {
      const storagePath = await uploadPetAvatar(supabase, petId, file);
      onAvatarChange(storagePath);
      setCacheKey(Date.now());
      onUploaded?.();
    } catch (err) {
      setError(getErrorMessage(err));
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleRemove = async () => {
    if (!supabase || !avatarUrl) return;

    setBusy(true);
    setError(null);

    try {
      await removePetAvatar(supabase, petId, avatarUrl);
      onAvatarChange(null);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setCacheKey(Date.now());
      onUploaded?.();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const displayAvatarUrl = previewUrl ?? avatarUrl;

  return (
    <div>
      <label className="mb-1 block text-xs font-bold text-gray-500">
        寵物頭像
      </label>
      <div className="flex items-center gap-4">
        {previewUrl ? (
          <img
            src={previewUrl}
            alt={`${petName} 頭像預覽`}
            className="h-16 w-16 shrink-0 rounded-2xl object-cover"
          />
        ) : (
          <PetAvatar
            name={petName}
            avatarUrl={displayAvatarUrl}
            size="lg"
            cacheKey={cacheKey}
          />
        )}
        <div className="min-w-0 flex-1 space-y-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={(e) => void handleSelectFile(e.target.files?.[0] ?? null)}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="w-full rounded-xl bg-gray-900 py-2.5 text-xs font-bold text-white disabled:opacity-50"
          >
            {busy ? '處理中…' : avatarUrl ? '更換照片' : '上傳照片'}
          </button>
          {avatarUrl && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleRemove()}
              className="w-full rounded-xl border border-gray-200 py-2 text-xs font-bold text-gray-500 disabled:opacity-50"
            >
              移除頭像
            </button>
          )}
          <p className="text-[10px] leading-relaxed text-gray-400">
            支援 JPG／PNG／WebP，最大 5MB
          </p>
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
