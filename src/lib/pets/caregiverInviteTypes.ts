export type CaregiverInvitePreview = {
  petName: string;
  inviterEmail: string;
  expiresAt: string;
};

export type CaregiverInviteLinkResult = {
  inviteToken: string;
  inviteUrl: string;
  expiresAt: string;
};

export type CaregiverInviteAcceptResult = {
  message: string;
  petId: string;
  petName: string;
};

export type PendingCaregiverInvite = {
  id: string;
  inviteToken: string;
  expiresAt: string;
  createDate: string;
  isExpired: boolean;
};

/** intro → auth → verify-email → pet-confirm → done */
export type CaregiverInviteStep =
  | 'intro'
  | 'auth'
  | 'verify-email'
  | 'pet-confirm'
  | 'done';
