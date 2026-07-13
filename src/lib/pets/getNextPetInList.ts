import type { PetRow } from '@/types/database';

/** 依列表順序取得下一隻寵物（循環），供連續打卡使用 */
export function getNextPetInList(
  pets: PetRow[],
  currentPetId: string,
): PetRow | null {
  if (pets.length <= 1) return null;
  const index = pets.findIndex((pet) => pet.id === currentPetId);
  if (index === -1) return pets[0] ?? null;
  return pets[(index + 1) % pets.length] ?? null;
}
