const STORAGE_KEY = 'animalink_active_pet_id';

export function getStoredActivePetId(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredActivePetId(petId: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, petId);
  } catch {
    // localStorage unavailable — ignore
  }
}

export function clearStoredActivePetId(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
