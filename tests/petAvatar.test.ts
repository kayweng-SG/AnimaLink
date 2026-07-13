import { describe, expect, it } from 'vitest';
import {
  buildPetAvatarStoragePath,
  resolvePetAvatarPublicUrl,
} from '@/lib/pets/petAvatarStorage';
import { validatePetAvatarFile } from '@/lib/pets/validatePetAvatarFile';

describe('validatePetAvatarFile', () => {
  it('accepts supported image types under size limit', () => {
    const file = new File(['x'], 'pet.jpg', { type: 'image/jpeg' });
    Object.defineProperty(file, 'size', { value: 1024 });
    expect(validatePetAvatarFile(file)).toBeNull();
  });

  it('rejects unsupported mime type', () => {
    const file = new File(['x'], 'pet.pdf', { type: 'application/pdf' });
    Object.defineProperty(file, 'size', { value: 1024 });
    expect(validatePetAvatarFile(file)).toBeTruthy();
  });

  it('rejects oversized files', () => {
    const file = new File(['x'], 'pet.jpg', { type: 'image/jpeg' });
    Object.defineProperty(file, 'size', { value: 6 * 1024 * 1024 });
    expect(validatePetAvatarFile(file)).toBeTruthy();
  });
});

describe('buildPetAvatarStoragePath', () => {
  it('stores avatar under pet id folder', () => {
    expect(buildPetAvatarStoragePath('pet-1', 'jpg')).toBe('pet-1/avatar.jpg');
  });
});

describe('resolvePetAvatarPublicUrl', () => {
  it('returns null for empty path', () => {
    const supabase = {
      storage: {
        from: () => ({
          getPublicUrl: () => ({ data: { publicUrl: 'https://example.com/a.jpg' } }),
        }),
      },
    } as never;

    expect(resolvePetAvatarPublicUrl(supabase, null)).toBeNull();
    expect(resolvePetAvatarPublicUrl(supabase, '')).toBeNull();
  });
});
