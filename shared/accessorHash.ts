/**
 * 存取者指紋雜湊（Edge IP / 客戶端 UUID），供分享與邀請預覽限流。
 */

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export function isValidAccessorHash(value: string | null | undefined): boolean {
  return typeof value === 'string' && /^[a-f0-9]{64}$/i.test(value);
}

export async function hashAccessorWithSalt(
  raw: string,
  salt: string,
): Promise<string> {
  return sha256Hex(`${salt}:${raw}`);
}

const CLIENT_ACCESSOR_STORAGE_KEY = 'animalink_accessor_id';

function getOrCreateClientAccessorId(): string {
  if (typeof window === 'undefined') return 'server';
  const existing = window.localStorage.getItem(CLIENT_ACCESSOR_STORAGE_KEY);
  if (existing) return existing;
  const created = crypto.randomUUID();
  window.localStorage.setItem(CLIENT_ACCESSOR_STORAGE_KEY, created);
  return created;
}

/** 瀏覽器直連 RPC 時的降級指紋（非 IP，但可抑制單一裝置濫用） */
export async function getClientAccessorHash(): Promise<string> {
  const clientId = getOrCreateClientAccessorId();
  return sha256Hex(`animalink-client:${clientId}`);
}
