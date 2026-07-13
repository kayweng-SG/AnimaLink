import { describe, expect, it } from 'vitest';
import { describePetClosure } from '@/lib/pets/describePetClosure';
import {
  filterActivePets,
  filterClosedPets,
  resolveActivePet,
} from '@/lib/pets/fetchUserPets';
import type { PetRow } from '@/types/database';

const pets: PetRow[] = [
  { id: 'a', name: '黑糖', lifecycleStatus: 'closed', closedReason: 'passed_away' },
  { id: 'b', name: '白糖', lifecycleStatus: 'active' },
];

describe('pet lifecycle filters', () => {
  it('filters active and closed pets', () => {
    expect(filterActivePets(pets).map((p) => p.id)).toEqual(['b']);
    expect(filterClosedPets(pets).map((p) => p.id)).toEqual(['a']);
  });

  it('resolveActivePet skips closed preferred id', () => {
    expect(resolveActivePet(pets, 'a')?.id).toBe('b');
    expect(resolveActivePet(pets, 'b')?.id).toBe('b');
  });

  it('returns null when all pets closed', () => {
    expect(resolveActivePet([pets[0]!], 'a')).toBeNull();
  });
});

describe('describePetClosure', () => {
  it('describes closed pet metadata', () => {
    const text = describePetClosure({
      lifecycleStatus: 'closed',
      closedReason: 'lost',
      closedAt: '2026-07-10T10:00:00Z',
      closedReasonNote: '於公園走失',
    });
    expect(text).toContain('走失');
    expect(text).toContain('於公園走失');
  });
});
