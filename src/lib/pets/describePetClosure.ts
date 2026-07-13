import { getPetCloseReasonLabel } from '@/data/petCloseReasons';
import type { PetCloseReason } from '@/lib/pets/petLifecycleTypes';

export function formatPetClosedAt(closedAt?: string | null): string | null {
  if (!closedAt) return null;
  const date = new Date(closedAt);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString('zh-TW', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function describePetClosure(
  pet: {
    lifecycleStatus?: string | null;
    closedAt?: string | null;
    closedReason?: string | null;
    closedReasonNote?: string | null;
  },
): string | null {
  if (pet.lifecycleStatus !== 'closed') return null;

  const parts: string[] = [];
  if (pet.closedReason) {
    parts.push(getPetCloseReasonLabel(pet.closedReason as PetCloseReason));
  } else {
    parts.push('已關閉');
  }

  const closedAtLabel = formatPetClosedAt(pet.closedAt);
  if (closedAtLabel) {
    parts.push(closedAtLabel);
  }

  if (pet.closedReasonNote?.trim()) {
    parts.push(pet.closedReasonNote.trim());
  }

  return parts.join(' · ');
}
