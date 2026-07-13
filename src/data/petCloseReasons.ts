import type { PetCloseReason } from '@/lib/pets/petLifecycleTypes';

export type PetCloseReasonOption = {
  id: PetCloseReason;
  label: string;
  icon: string;
  description: string;
};

export const PET_CLOSE_REASONS: PetCloseReasonOption[] = [
  {
    id: 'passed_away',
    label: '寵物過世',
    icon: '🕯️',
    description: '紀念與保存過往健康與行為資料',
  },
  {
    id: 'lost',
    label: '走失',
    icon: '🔍',
    description: '保留走失前的紀錄以便日後查閱',
  },
  {
    id: 'rehomed',
    label: '送養',
    icon: '🏡',
    description: '寵物已移交新家庭照顧',
  },
  {
    id: 'returned_home',
    label: '送回老家',
    icon: '🚗',
    description: '寵物已返回原飼養地或寄養處',
  },
];

export function getPetCloseReasonLabel(reason: PetCloseReason | string): string {
  return PET_CLOSE_REASONS.find((item) => item.id === reason)?.label ?? '已關閉';
}
