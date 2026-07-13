import { describe, expect, it } from 'vitest';
import { toPetProfileInput } from '@/components/pets/AddPetForm';
import { evaluateArchivePet } from '@/lib/pets/archivePetProfile';
import { evaluateUnbindPetFromAccount } from '@/lib/pets/unbindPetFromUser';
import type { PetCaregiver } from '@/lib/pets/petCaregiverTypes';
import { resolveActivePet } from '@/lib/pets/fetchUserPets';

function caregiver(
  userId: string,
  role: 'PRIMARY' | 'MEMBER',
  email = `${userId}@test.com`,
): PetCaregiver {
  return {
    bindingId: `b-${userId}`,
    userId,
    email,
    role,
    createDate: null,
  };
}

describe('pet management', () => {
  it('resolveActivePet prefers stored id', () => {
    const pets = [
      { id: 'a', name: 'A', bindingRole: 'PRIMARY' },
      { id: 'b', name: 'B', bindingRole: 'PRIMARY' },
    ];
    expect(resolveActivePet(pets, 'b')?.id).toBe('b');
    expect(resolveActivePet(pets, null)?.id).toBe('a');
  });

  it('toPetProfileInput maps form values', () => {
    const input = toPetProfileInput({
      name: 'Mega',
      breedId: '',
      breedLabel: '柴犬',
      birthDate: '2020-01-01',
      currentWeight: '12.5',
      gender: 'MALE',
      isNeutered: true,
    });
    expect(input.name).toBe('Mega');
    expect(input.currentWeight).toBe(12.5);
    expect(input.gender).toBe('MALE');
  });

  it('evaluateUnbindPetFromAccount blocks primary with co-parents', () => {
    const caregivers = [caregiver('u1', 'PRIMARY'), caregiver('u2', 'MEMBER')];
    expect(evaluateUnbindPetFromAccount(caregivers, 'u1').allowed).toBe(false);
  });

  it('evaluateUnbindPetFromAccount blocks sole primary (must archive)', () => {
    const caregivers = [caregiver('u1', 'PRIMARY')];
    expect(evaluateUnbindPetFromAccount(caregivers, 'u1').allowed).toBe(false);
  });

  it('evaluateUnbindPetFromAccount allows member to leave', () => {
    const caregivers = [caregiver('u1', 'PRIMARY'), caregiver('u2', 'MEMBER')];
    expect(evaluateUnbindPetFromAccount(caregivers, 'u2').allowed).toBe(true);
  });

  it('evaluateArchivePet allows sole primary', () => {
    const caregivers = [caregiver('u1', 'PRIMARY')];
    expect(evaluateArchivePet(caregivers, 'u1').allowed).toBe(true);
  });

  it('evaluateArchivePet blocks primary with co-parents', () => {
    const caregivers = [caregiver('u1', 'PRIMARY'), caregiver('u2', 'MEMBER')];
    expect(evaluateArchivePet(caregivers, 'u1').allowed).toBe(false);
  });

  it('evaluateArchivePet blocks member', () => {
    const caregivers = [caregiver('u1', 'PRIMARY'), caregiver('u2', 'MEMBER')];
    expect(evaluateArchivePet(caregivers, 'u2').allowed).toBe(false);
  });
});
