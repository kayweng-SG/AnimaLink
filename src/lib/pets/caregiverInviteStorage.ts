const STORAGE_KEY = 'animalink_pending_caregiver_invite';

export function storePendingCaregiverInvite(token: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, token);
  } catch {
    // ignore quota errors
  }
}

export function getPendingCaregiverInvite(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function clearPendingCaregiverInvite(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
