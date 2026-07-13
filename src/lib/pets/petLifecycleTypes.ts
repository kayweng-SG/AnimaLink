export type PetLifecycleStatus = 'active' | 'closed';

export type PetCloseReason =
  | 'passed_away'
  | 'lost'
  | 'rehomed'
  | 'returned_home';

export type PetLifecycleFields = {
  lifecycleStatus: PetLifecycleStatus;
  closedAt?: string | null;
  closedReason?: PetCloseReason | null;
  closedReasonNote?: string | null;
};

export function isPetActive(
  pet: { lifecycleStatus?: string | null },
): boolean {
  return pet.lifecycleStatus !== 'closed';
}

export function isPetClosed(
  pet: { lifecycleStatus?: string | null },
): boolean {
  return pet.lifecycleStatus === 'closed';
}
