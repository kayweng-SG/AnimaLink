import { describe, expect, it } from 'vitest';
import { getNextPetInList } from '@/lib/pets/getNextPetInList';
import type { PetRow } from '@/types/database';

const pets: PetRow[] = [
  { id: 'a', name: 'Mega' },
  { id: 'b', name: 'Luna' },
  { id: 'c', name: 'Kiwi' },
];

describe('getNextPetInList', () => {
  it('returns null for single pet', () => {
    expect(getNextPetInList([pets[0]!], 'a')).toBeNull();
  });

  it('cycles to next pet in list order', () => {
    expect(getNextPetInList(pets, 'a')?.id).toBe('b');
    expect(getNextPetInList(pets, 'b')?.id).toBe('c');
    expect(getNextPetInList(pets, 'c')?.id).toBe('a');
  });
});
