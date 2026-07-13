export type PetCaregiver = {
  bindingId: string;
  userId: string;
  email: string;
  role: 'PRIMARY' | 'MEMBER' | string;
  createDate: string | null;
  caregiverTitle: string | null;
};

export type PetCaregiverRpcResult = {
  status: 'ok' | 'error';
  message: string;
  user_id?: string;
};
