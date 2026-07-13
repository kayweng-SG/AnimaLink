const MAX_PET_AVATAR_BYTES = 5 * 1024 * 1024;

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const EXTENSION_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

export function getPetAvatarExtension(mimeType: string): string | null {
  return EXTENSION_BY_MIME[mimeType] ?? null;
}

export function validatePetAvatarFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return '請上傳 JPG、PNG、WebP 或 GIF 圖片';
  }
  if (file.size > MAX_PET_AVATAR_BYTES) {
    return '圖片大小不可超過 5MB';
  }
  return null;
}
